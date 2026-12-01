import pool from '../config/db.js';

export const obtenerCategorias = async () => {
  const res = await pool.query('SELECT * FROM categorias WHERE activa = TRUE ORDER BY nombre ASC');
  return res.rows;
};

export const crearCategoria = async ({ nombre, descripcion }) => {
  const res = await pool.query(
    'INSERT INTO categorias (nombre, descripcion) VALUES ($1, $2) RETURNING *',
    [nombre, descripcion || null]
  );
  return res.rows[0];
};