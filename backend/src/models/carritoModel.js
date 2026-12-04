import pool from '../config/db.js';

export const obtenerOCrearCarrito = async (idCliente) => {
  let res = await pool.query(
    'SELECT id_carrito FROM carritos WHERE id_cliente = $1',
    [idCliente]
  );

  if (res.rows.length === 0) {
    res = await pool.query(
      'INSERT INTO carritos (id_cliente) VALUES ($1) RETURNING id_carrito',
      [idCliente]
    );
  }
  return res.rows[0].id_carrito;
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
    INNER JOIN productos p ON dc.id_producto = p.id_producto
    WHERE dc.id_carrito = $1
    ORDER BY dc.id_detalle_carrito ASC
  `;
  const { rows } = await pool.query(query, [idCarrito]);
  const total = rows.reduce((acc, item) => acc + Number(item.subtotal), 0);

  return {
    id_carrito: idCarrito,
    items: rows,
    total: Number(total.toFixed(2))
  };
};

export const agregarItem = async (idCliente, idProducto, cantidad) => {
  const idCarrito = await obtenerOCrearCarrito(idCliente);

  const existente = await pool.query(
    'SELECT id_detalle_carrito, cantidad FROM detalle_carritos WHERE id_carrito = $1 AND id_producto = $2',
    [idCarrito, idProducto]
  );

  let resultado;
  if (existente.rows.length > 0) {
    const nuevaCantidad = existente.rows[0].cantidad + cantidad;
    const { rows } = await pool.query(
      'UPDATE detalle_carritos SET cantidad = $1 WHERE id_detalle_carrito = $2 RETURNING *',
      [nuevaCantidad, existente.rows[0].id_detalle_carrito]
    );
    resultado = rows[0];
  } else {
    const { rows } = await pool.query(
      'INSERT INTO detalle_carritos (id_carrito, id_producto, cantidad) VALUES ($1, $2, $3) RETURNING *',
      [idCarrito, idProducto, cantidad]
    );
    resultado = rows[0];
  }

  await pool.query('UPDATE carritos SET actualizado_en = NOW() WHERE id_carrito = $1', [idCarrito]);
  return resultado;
};

export const actualizarCantidad = async (idCliente, idProducto, cantidad) => {
  const idCarrito = await obtenerOCrearCarrito(idCliente);

  if (cantidad <= 0) {
    await pool.query(
      'DELETE FROM detalle_carritos WHERE id_carrito = $1 AND id_producto = $2',
      [idCarrito, idProducto]
    );
    await pool.query('UPDATE carritos SET actualizado_en = NOW() WHERE id_carrito = $1', [idCarrito]);
    return null;
  }

  const { rows } = await pool.query(
    'UPDATE detalle_carritos SET cantidad = $1 WHERE id_carrito = $2 AND id_producto = $3 RETURNING *',
    [cantidad, idCarrito, idProducto]
  );
  await pool.query('UPDATE carritos SET actualizado_en = NOW() WHERE id_carrito = $1', [idCarrito]);
  return rows[0];
};

export const eliminarItem = async (idCliente, idProducto) => {
  const idCarrito = await obtenerOCrearCarrito(idCliente);
  await pool.query(
    'DELETE FROM detalle_carritos WHERE id_carrito = $1 AND id_producto = $2',
    [idCarrito, idProducto]
  );
  await pool.query('UPDATE carritos SET actualizado_en = NOW() WHERE id_carrito = $1', [idCarrito]);
};