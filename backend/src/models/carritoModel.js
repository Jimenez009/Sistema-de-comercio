import pool from '../config/db.js';

export const obtenerCarritoPorUsuario = async (usuarioId) => {
  const query = `
    SELECT
      c.id AS carrito_id,
      c.usuario_id,
      c.actualizado_en,
      ci.id AS item_id,
      ci.producto_id,
      ci.cantidad,
      p.nombre,
      p.precio,
      p.stock,
      p.imagen_url,
      (ci.cantidad * p.precio) AS subtotal
    FROM carritos c
    LEFT JOIN carrito_items ci ON ci.carrito_id = c.id
    LEFT JOIN productos p ON p.id = ci.producto_id
    WHERE c.usuario_id = $1
    ORDER BY ci.id ASC
  `;
  const { rows } = await pool.query(query, [usuarioId]);
  return rows;
};

export const obtenerOCrearCarrito = async (usuarioId) => {
  const buscar = await pool.query(
    'SELECT * FROM carritos WHERE usuario_id = $1 LIMIT 1',
    [usuarioId]
  );

  if (buscar.rows.length > 0) {
    return buscar.rows[0];
  }

  const crear = await pool.query(
    'INSERT INTO carritos (usuario_id) VALUES ($1) RETURNING *',
    [usuarioId]
  );
  return crear.rows[0];
};

export const buscarItemCarrito = async (carritoId, productoId) => {
  const { rows } = await pool.query(
    'SELECT * FROM carrito_items WHERE carrito_id = $1 AND producto_id = $2 LIMIT 1',
    [carritoId, productoId]
  );
  return rows[0] || null;
};

export const agregarItemCarrito = async (carritoId, productoId, cantidad) => {
  const { rows } = await pool.query(
    `INSERT INTO carrito_items (carrito_id, producto_id, cantidad)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [carritoId, productoId, cantidad]
  );
  return rows[0];
};

export const actualizarCantidadItem = async (itemId, usuarioId, cantidad) => {
  const { rows } = await pool.query(
    `UPDATE carrito_items ci
     SET cantidad = $1
     FROM carritos c
     WHERE ci.id = $2
       AND ci.carrito_id = c.id
       AND c.usuario_id = $3
     RETURNING ci.*`,
    [cantidad, itemId, usuarioId]
  );
  return rows[0] || null;
};

export const eliminarItemCarrito = async (itemId, usuarioId) => {
  const { rows } = await pool.query(
    `DELETE FROM carrito_items ci
     USING carritos c
     WHERE ci.id = $1
       AND ci.carrito_id = c.id
       AND c.usuario_id = $2
     RETURNING ci.*`,
    [itemId, usuarioId]
  );
  return rows[0] || null;
};

export const vaciarCarritoPorUsuario = async (usuarioId, client = pool) => {
  const { rowCount } = await client.query(
    `DELETE FROM carrito_items
     WHERE carrito_id IN (SELECT id FROM carritos WHERE usuario_id = $1)`,
    [usuarioId]
  );
  return rowCount;
};