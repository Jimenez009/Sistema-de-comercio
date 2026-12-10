import pool from '../config/db.js';
import { registrarBitacora } from '../utils/bitacora.js';

export const crearPedidoTransaccion = async ({
  idUsuario,
  idCliente,
  codigoCupon,
  metodoPago = 'TARJETA',
  direccionEnvio
}) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const carritoRes = await client.query(
      'SELECT id_carrito FROM carritos WHERE id_cliente = $1',
      [idCliente]
    );
    if (carritoRes.rows.length === 0) {
      throw { status: 400, message: 'El cliente no tiene un carrito activo.' };
    }
    const idCarrito = carritoRes.rows[0].id_carrito;

    const itemsRes = await client.query(
      `SELECT dc.id_producto, dc.cantidad, p.nombre, p.precio, p.stock
       FROM detalle_carritos dc
       INNER JOIN productos p ON dc.id_producto = p.id_producto
       WHERE dc.id_carrito = $1
       FOR UPDATE OF p`,
      [idCarrito]
    );

    if (itemsRes.rows.length === 0) {
      throw { status: 400, message: 'El carrito está vacío.' };
    }

    let subtotal = 0;
    for (const item of itemsRes.rows) {
      if (item.stock < item.cantidad) {
        throw {
          status: 400,
          message: `Stock insuficiente para "${item.nombre}". Disponible: ${item.stock}`
        };
      }
      subtotal += Number(item.precio) * Number(item.cantidad);
    }
    subtotal = Number(subtotal.toFixed(2));

    let idCupon = null;
    let descuento = 0;
    if (codigoCupon) {
      const cuponRes = await client.query(
        `SELECT id_cupon, tipo_descuento, valor
         FROM cupones
         WHERE UPPER(codigo) = UPPER($1)
           AND activo = true
           AND (fecha_expiracion IS NULL OR fecha_expiracion >= CURRENT_DATE)
           AND (usos_maximos IS NULL OR usos_actuales < usos_maximos)
         FOR UPDATE`,
        [codigoCupon]
      );
      if (cuponRes.rows.length === 0) {
        throw { status: 400, message: 'El cupón no es válido, expiró o alcanzó su límite de usos.' };
      }
      const cupon = cuponRes.rows[0];
      idCupon = cupon.id_cupon;

      if (cupon.tipo_descuento === 'PORCENTAJE') {
        descuento = Number(((subtotal * Number(cupon.valor)) / 100).toFixed(2));
      } else {
        descuento = Math.min(subtotal, Number(cupon.valor));
      }

      await client.query(
        'UPDATE cupones SET usos_actuales = usos_actuales + 1 WHERE id_cupon = $1',
        [idCupon]
      );
    }

    const baseImponible = Math.max(0, subtotal - descuento);
    const impuesto = Number((baseImponible * 0.15).toFixed(2));
    const total = Number((baseImponible + impuesto).toFixed(2));

    let direccionFinal = direccionEnvio;
    if (!direccionFinal) {
      const dirRes = await client.query(
        'SELECT direccion, ciudad FROM clientes WHERE id_cliente = $1',
        [idCliente]
      );
      if (dirRes.rows.length > 0) {
        direccionFinal = `${dirRes.rows[0].direccion || ''}, ${dirRes.rows[0].ciudad || ''}`.trim();
      }
    }

    const pedidoRes = await client.query(
      `INSERT INTO pedidos (id_cliente, id_cupon, subtotal, descuento, impuesto, total, estado, direccion_envio)
       VALUES ($1, $2, $3, $4, $5, $6, 'PAGADO', $7)
       RETURNING *`,
      [idCliente, idCupon, subtotal, descuento, impuesto, total, direccionFinal || 'Entrega en tienda']
    );
    const pedido = pedidoRes.rows[0];

    for (const item of itemsRes.rows) {
      const subItem = Number((Number(item.precio) * Number(item.cantidad)).toFixed(2));
      await client.query(
        `INSERT INTO detalle_pedidos (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
         VALUES ($1, $2, $3, $4, $5)`,
        [pedido.id_pedido, item.id_producto, item.cantidad, item.precio, subItem]
      );

      await client.query(
        'UPDATE productos SET stock = stock - $1 WHERE id_producto = $2',
        [item.cantidad, item.id_producto]
      );
    }

    const referenciaTransaccion = `TXN-${pedido.id_pedido}-${Date.now()}`;
    await client.query(
      `INSERT INTO pagos (id_pedido, metodo_pago, referencia_transaccion, monto, estado_pago)
       VALUES ($1, $2, $3, $4, 'COMPLETADO')`,
      [pedido.id_pedido, metodoPago, referenciaTransaccion, total]
    );

    await client.query('DELETE FROM detalle_carritos WHERE id_carrito = $1', [idCarrito]);
    await client.query('UPDATE carritos SET actualizado_en = NOW() WHERE id_carrito = $1', [idCarrito]);

    await client.query(
      `INSERT INTO bitacora (id_usuario, accion, tabla_afectada, descripcion)
       VALUES ($1, 'COMPRA_CONFIRMADA', 'pedidos', $2)`,
      [idUsuario, `Pedido #${pedido.id_pedido} confirmado por $${total.toFixed(2)} (Impuesto: $${impuesto.toFixed(2)}, Ref: ${referenciaTransaccion})`]
    );

    await client.query('COMMIT');
    return pedido;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const listarPedidosPorCliente = async (idCliente) => {
  const { rows } = await pool.query(
    `SELECT p.*, pg.metodo_pago, pg.referencia_transaccion, pg.estado_pago
     FROM pedidos p
     LEFT JOIN pagos pg ON p.id_pedido = pg.id_pedido
     WHERE p.id_cliente = $1
     ORDER BY p.id_pedido DESC`,
    [idCliente]
  );
  return rows;
};

export const listarTodosLosPedidos = async () => {
  const { rows } = await pool.query(
    `SELECT p.*, COALESCE(c.nombre || ' ' || c.apellido, u.email) AS cliente_nombre,
            pg.metodo_pago, pg.referencia_transaccion, pg.estado_pago
     FROM pedidos p
     INNER JOIN clientes c ON p.id_cliente = c.id_cliente
     INNER JOIN usuarios u ON c.id_usuario = u.id_usuario
     LEFT JOIN pagos pg ON p.id_pedido = pg.id_pedido
     ORDER BY p.id_pedido DESC`
  );
  return rows;
};


const TRANSICIONES_PEDIDO = {
  PENDIENTE: ['PAGADO', 'CANCELADO'],
  PAGADO: ['ENVIADO', 'CANCELADO'],
  ENVIADO: ['ENTREGADO', 'CANCELADO'],
  ENTREGADO: [],
  CANCELADO: []
};

export const obtenerPedidoPorId = async (idPedido) => {
  const pedidoRes = await pool.query(
    `SELECT p.*, pg.metodo_pago, pg.referencia_transaccion, pg.estado_pago
     FROM pedidos p
     LEFT JOIN pagos pg ON p.id_pedido = pg.id_pedido
     WHERE p.id_pedido = $1`,
    [idPedido]
  );
  if (pedidoRes.rows.length === 0) return null;

  const itemsRes = await pool.query(
    `SELECT dp.id_producto, pr.sku, pr.nombre, pr.imagen_url,
            dp.cantidad, dp.precio_unitario, dp.subtotal
     FROM detalle_pedidos dp
     INNER JOIN productos pr ON dp.id_producto = pr.id_producto
     WHERE dp.id_pedido = $1
     ORDER BY dp.id_detalle_pedido ASC`,
    [idPedido]
  );

  return { pedido: pedidoRes.rows[0], items: itemsRes.rows };
};

export const actualizarEstadoPedido = async (idPedido, nuevoEstado, idUsuario) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const actualRes = await client.query(
      'SELECT estado FROM pedidos WHERE id_pedido = $1 FOR UPDATE',
      [idPedido]
    );
    if (actualRes.rows.length === 0) {
      throw { status: 404, message: 'Pedido no encontrado.' };
    }

    const estadoActual = actualRes.rows[0].estado;
    const permitidos = TRANSICIONES_PEDIDO[estadoActual] || [];
    if (!permitidos.includes(nuevoEstado)) {
      throw {
        status: 400,
        message: permitidos.length
          ? `Un pedido ${estadoActual} solo puede pasar a: ${permitidos.join(', ')}.`
          : `Un pedido ${estadoActual} ya no se puede modificar.`
      };
    }

    if (nuevoEstado === 'CANCELADO') {
      await client.query(
        `UPDATE productos p
         SET stock = p.stock + dp.cantidad
         FROM detalle_pedidos dp
         WHERE dp.id_pedido = $1 AND dp.id_producto = p.id_producto`,
        [idPedido]
      );
    }

    const { rows } = await client.query(
      'UPDATE pedidos SET estado = $1 WHERE id_pedido = $2 RETURNING *',
      [nuevoEstado, idPedido]
    );

    await registrarBitacora(
      idUsuario,
      'CAMBIO_ESTADO_PEDIDO',
      'pedidos',
      `Pedido #${idPedido}: ${estadoActual} → ${nuevoEstado}${nuevoEstado === 'CANCELADO' ? ' (stock devuelto)' : ''}`,
      client
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};