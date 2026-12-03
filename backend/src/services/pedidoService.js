import pool from '../config/db.js';
import {
  obtenerCarritoPorUsuario,
  vaciarCarritoPorUsuario,
} from '../models/carritoModel.js';
import {
  obtenerCuponPorCodigo,
  incrementarUsoCupon,
} from '../models/cuponModel.js';

const crearError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

export const crearPedidoDesdeCarrito = async ({ usuarioId, codigoCupon, direccionEnvio }) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const filasCarrito = await obtenerCarritoPorUsuario(usuarioId);
    const items = filasCarrito.filter((row) => row.item_id !== null);

    if (items.length === 0) {
      throw crearError(400, 'El carrito está vacío');
    }

    let subtotal = 0;
    const detalleItems = [];

    for (const item of items) {
      const prodRes = await client.query(
        'SELECT id, nombre, precio, stock FROM productos WHERE id = $1 FOR UPDATE',
        [item.producto_id]
      );

      if (prodRes.rows.length === 0) {
        throw crearError(404, `Producto con ID ${item.producto_id} no encontrado`);
      }

      const producto = prodRes.rows[0];
      if (item.cantidad > producto.stock) {
        throw crearError(400, `Stock insuficiente para "${producto.nombre}"`);
      }

      const precioUnitario = Number(producto.precio);
      const lineaSubtotal = precioUnitario * Number(item.cantidad);
      subtotal += lineaSubtotal;

      detalleItems.push({
        producto_id: producto.id,
        cantidad: Number(item.cantidad),
        precio_unitario: precioUnitario,
        subtotal: lineaSubtotal,
      });

      await client.query(
        'UPDATE productos SET stock = stock - $1 WHERE id = $2',
        [item.cantidad, producto.id]
      );
    }

    let descuento = 0;
    let cuponAplicado = null;

    if (codigoCupon && String(codigoCupon).trim() !== '') {
      const cupon = await obtenerCuponPorCodigo(codigoCupon);

      if (!cupon || !cupon.activo) {
        throw crearError(400, 'El cupón no existe o está inactivo');
      }

      if (cupon.fecha_expiracion && new Date(cupon.fecha_expiracion) < new Date()) {
        throw crearError(400, 'El cupón ha expirado');
      }

      if (
        cupon.usos_maximos !== null &&
        Number(cupon.usos_actuales || 0) >= Number(cupon.usos_maximos)
      ) {
        throw crearError(400, 'El cupón alcanzó su límite de usos');
      }

      const montoMinimo = Number(cupon.monto_minimo || 0);
      if (subtotal < montoMinimo) {
        throw crearError(400, `El subtotal mínimo para este cupón es ${montoMinimo}`);
      }

      const valor = Number(cupon.valor_descuento);
      if (cupon.tipo_descuento === 'PORCENTAJE') {
        descuento = Number(((subtotal * valor) / 100).toFixed(2));
      } else {
        descuento = Math.min(subtotal, valor);
      }

      cuponAplicado = cupon;
    }

    const total = Math.max(0, Number((subtotal - descuento).toFixed(2)));

    const pedidoRes = await client.query(
      `INSERT INTO pedidos (
        usuario_id,
        cupon_id,
        subtotal,
        descuento,
        total,
        direccion_envio,
        estado
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'PENDIENTE')
      RETURNING *`,
      [
        usuarioId,
        cuponAplicado ? cuponAplicado.id : null,
        subtotal,
        descuento,
        total,
        direccionEnvio || null,
      ]
    );

    const pedido = pedidoRes.rows[0];

    for (const det of detalleItems) {
      await client.query(
        `INSERT INTO pedido_items (
          pedido_id,
          producto_id,
          cantidad,
          precio_unitario,
          subtotal
        )
        VALUES ($1, $2, $3, $4, $5)`,
        [pedido.id, det.producto_id, det.cantidad, det.precio_unitario, det.subtotal]
      );
    }

    if (cuponAplicado) {
      await incrementarUsoCupon(cuponAplicado.id, client);
    }

    await vaciarCarritoPorUsuario(usuarioId, client);

    await client.query('COMMIT');

    return {
      ...pedido,
      items: detalleItems,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};