import pool from '../config/db.js';

export const obtenerOCrearCarrito = async (idCliente) => {
  const resultado = await pool.query(
    `INSERT INTO carritos (id_cliente)
     VALUES ($1)
     ON CONFLICT (id_cliente) DO NOTHING
     RETURNING id_carrito`,
    [idCliente]
  );

  if (resultado.rows.length > 0) {
    return resultado.rows[0].id_carrito;
  }

  const carritoExistente = await pool.query(
    'SELECT id_carrito FROM carritos WHERE id_cliente = $1',
    [idCliente]
  );

  return carritoExistente.rows[0].id_carrito;
};

export const obtenerItemsCarrito = async (idCliente) => {
  const idCarrito = await obtenerOCrearCarrito(idCliente);

  const query = `
    SELECT
      dc.id_detalle_carrito,
      dc.id_producto,
      p.sku,
      p.nombre,
      p.precio,
      p.stock,
      p.imagen_url,
      dc.cantidad,
      (dc.cantidad * p.precio) AS subtotal
    FROM detalle_carritos dc
    INNER JOIN productos p
      ON dc.id_producto = p.id_producto
    WHERE dc.id_carrito = $1
    ORDER BY dc.id_detalle_carrito ASC
  `;

  const { rows } = await pool.query(query, [idCarrito]);

  const total = rows.reduce(
    (acumulado, item) => acumulado + Number(item.subtotal),
    0
  );

  return {
    id_carrito: idCarrito,
    items: rows,
    total: Number(total.toFixed(2))
  };
};


export const agregarItem = async (idCliente, idProducto, cantidad) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const idCarrito = await obtenerOCrearCarritoEnTransaccion(
      client,
      idCliente
    );

    const productoRes = await client.query(
      `SELECT id_producto, nombre, precio, stock, activo
       FROM productos
       WHERE id_producto = $1
       FOR UPDATE`,
      [idProducto]
    );

    if (productoRes.rows.length === 0) {
      throw {
        status: 404,
        message: 'El producto no existe.'
      };
    }

    const producto = productoRes.rows[0];

    if (!producto.activo) {
      throw {
        status: 400,
        message: 'Este producto ya no está disponible.'
      };
    }

    const existenteRes = await client.query(
      `SELECT id_detalle_carrito, cantidad
       FROM detalle_carritos
       WHERE id_carrito = $1 AND id_producto = $2
       ORDER BY id_detalle_carrito ASC
       FOR UPDATE`,
      [idCarrito, idProducto]
    );

    const cantidadExistente = existenteRes.rows.reduce(
      (total, item) => total + Number(item.cantidad),
      0
    );

    const nuevaCantidad = cantidadExistente + cantidad;

    // Comprobar que exista suficiente stock.
    if (nuevaCantidad > Number(producto.stock)) {
      throw {
        status: 400,
        message: `Stock insuficiente para "${producto.nombre}". Disponible: ${producto.stock}.`
      };
    }

    let resultado;

    if (existenteRes.rows.length > 0) {

      const idDetalle = existenteRes.rows[0].id_detalle_carrito;

      const actualizarRes = await client.query(
        `UPDATE detalle_carritos
         SET cantidad = $1
         WHERE id_detalle_carrito = $2
         RETURNING *`,
        [nuevaCantidad, idDetalle]
      );

      resultado = actualizarRes.rows[0];

      await client.query(
        `DELETE FROM detalle_carritos
         WHERE id_carrito = $1
           AND id_producto = $2
           AND id_detalle_carrito <> $3`,
        [idCarrito, idProducto, idDetalle]
      );

    } else {

      const insertarRes = await client.query(
        `INSERT INTO detalle_carritos
          (id_carrito, id_producto, cantidad)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [idCarrito, idProducto, cantidad]
      );

      resultado = insertarRes.rows[0];
    }

    await client.query(
      `UPDATE carritos
       SET actualizado_en = NOW()
       WHERE id_carrito = $1`,
      [idCarrito]
    );

    await client.query('COMMIT');

    return resultado;

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;

  } finally {
    client.release();
  }
};


export const actualizarCantidad = async (
  idCliente,
  idProducto,
  cantidad
) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const carritoRes = await client.query(
      'SELECT id_carrito FROM carritos WHERE id_cliente = $1',
      [idCliente]
    );

    if (carritoRes.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    const idCarrito = carritoRes.rows[0].id_carrito;

    const productoRes = await client.query(
      `SELECT id_producto, nombre, stock, activo
       FROM productos
       WHERE id_producto = $1
       FOR UPDATE`,
      [idProducto]
    );

    if (productoRes.rows.length === 0) {
      throw {
        status: 404,
        message: 'El producto no existe.'
      };
    }

    const producto = productoRes.rows[0];

    if (!producto.activo) {
      throw {
        status: 400,
        message: 'Este producto ya no está disponible.'
      };
    }

    const existenteRes = await client.query(
      `SELECT id_detalle_carrito, cantidad
       FROM detalle_carritos
       WHERE id_carrito = $1 AND id_producto = $2
       ORDER BY id_detalle_carrito ASC
       FOR UPDATE`,
      [idCarrito, idProducto]
    );

    if (existenteRes.rows.length === 0) {
      await client.query('COMMIT');
      return null;
    }

    if (cantidad > Number(producto.stock)) {
      throw {
        status: 400,
        message: `Stock insuficiente para "${producto.nombre}". Disponible: ${producto.stock}.`
      };
    }

    const idDetalle = existenteRes.rows[0].id_detalle_carrito;

    const actualizarRes = await client.query(
      `UPDATE detalle_carritos
       SET cantidad = $1
       WHERE id_detalle_carrito = $2
       RETURNING *`,
      [cantidad, idDetalle]
    );

    // Eliminar posibles registros duplicados.
    await client.query(
      `DELETE FROM detalle_carritos
       WHERE id_carrito = $1
         AND id_producto = $2
         AND id_detalle_carrito <> $3`,
      [idCarrito, idProducto, idDetalle]
    );

    await client.query(
      `UPDATE carritos
       SET actualizado_en = NOW()
       WHERE id_carrito = $1`,
      [idCarrito]
    );

    await client.query('COMMIT');

    return actualizarRes.rows[0];

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;

  } finally {
    client.release();
  }
};


export const eliminarItem = async (idCliente, idProducto) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const carritoRes = await client.query(
      'SELECT id_carrito FROM carritos WHERE id_cliente = $1',
      [idCliente]
    );

    if (carritoRes.rows.length === 0) {
      await client.query('COMMIT');
      return;
    }

    const idCarrito = carritoRes.rows[0].id_carrito;

    await client.query(
      `DELETE FROM detalle_carritos
       WHERE id_carrito = $1 AND id_producto = $2`,
      [idCarrito, idProducto]
    );

    await client.query(
      `UPDATE carritos
       SET actualizado_en = NOW()
       WHERE id_carrito = $1`,
      [idCarrito]
    );

    await client.query('COMMIT');

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;

  } finally {
    client.release();
  }
};


async function obtenerOCrearCarritoEnTransaccion(client, idCliente) {
  const resultado = await client.query(
    `INSERT INTO carritos (id_cliente)
     VALUES ($1)
     ON CONFLICT (id_cliente) DO NOTHING
     RETURNING id_carrito`,
    [idCliente]
  );

  if (resultado.rows.length > 0) {
    return resultado.rows[0].id_carrito;
  }

  const carritoRes = await client.query(
    'SELECT id_carrito FROM carritos WHERE id_cliente = $1',
    [idCliente]
  );

  return carritoRes.rows[0].id_carrito;
}
