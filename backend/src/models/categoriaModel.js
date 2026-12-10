import pool from '../config/db.js';

export const obtenerTodas = async () => {
    const { rows } = await pool.query(
    `SELECT c.*,
            (SELECT COUNT(*)::int FROM productos p
             WHERE p.id_categoria = c.id_categoria AND p.activo = true) AS total_productos
     FROM categorias c
     ORDER BY c.id_categoria ASC`
  );
  return rows;
};

export const crear = async ({ nombre, descripcion }) => {
  const { rows } = await pool.query(
    'INSERT INTO categorias (nombre, descripcion) VALUES ($1, $2) RETURNING *',
    [nombre, descripcion || null]
  );
  return rows[0];
};

export const actualizar = async (idCategoria, { nombre, descripcion }) => {
  const { rows } = await pool.query(
    `UPDATE categorias
     SET nombre = COALESCE($1, nombre),
         descripcion = COALESCE($2, descripcion)
     WHERE id_categoria = $3
     RETURNING *`,
    [nombre, descripcion, idCategoria]
  );
  return rows[0] || null;
};

export const eliminar = async (idCategoria) => {
  const enUso = await pool.query(
    'SELECT COUNT(*)::int AS total FROM productos WHERE id_categoria = $1 AND activo = true',
    [idCategoria]
  );
  if (enUso.rows[0].total > 0) {
    throw { status: 400, message: 'No se puede eliminar la categoría porque tiene productos activos.' };
  }

  const { rows } = await pool.query(
    'DELETE FROM categorias WHERE id_categoria = $1 RETURNING *',
    [idCategoria]
  );
  return rows[0] || null;
};