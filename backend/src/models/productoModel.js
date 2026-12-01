import pool from '../config/db.js';

export const listarProductosPaginados = async ({ q, idCategoria, page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;
  const condiciones = ['p.activo = TRUE'];
  const valores = [];

  if (q) {
    valores.push(`%${q}%`);
    condiciones.push(`(p.nombre ILIKE $${valores.length} OR p.descripcion ILIKE $${valores.length})`);
  }

  if (idCategoria) {
    valores.push(idCategoria);
    condiciones.push(`p.id_categoria = $${valores.length}`);
  }

  const whereClause = `WHERE ${condiciones.join(' AND ')}`;

  const countRes = await pool.query(`SELECT COUNT(*) FROM productos p ${whereClause}`, valores);
  const totalRegistros = parseInt(countRes.rows[0].count, 10);

  valores.push(limit, offset);
  const dataQuery = `
    SELECT p.*, c.nombre AS categoria_nombre
    FROM productos p
    JOIN categorias c ON p.id_categoria = c.id_categoria
    ${whereClause}
    ORDER BY p.creado_en DESC
    LIMIT $${valores.length - 1} OFFSET $${valores.length}
  `;
  const dataRes = await pool.query(dataQuery, valores);

  return {
    productos: dataRes.rows,
    paginacion: {
      totalRegistros,
      paginaActual: Number(page),
      totalPaginas: Math.ceil(totalRegistros / limit),
      limite: Number(limit),
    },
  };
};

export const obtenerProductoPorId = async (id) => {
  const res = await pool.query(
    `SELECT p.*, c.nombre AS categoria_nombre
     FROM productos p
     JOIN categorias c ON p.id_categoria = c.id_categoria
     WHERE p.id_producto = $1 AND p.activo = TRUE`,
    [id]
  );
  return res.rows[0];
};

export const crearProducto = async ({ id_categoria, sku, nombre, descripcion, precio, stock, imagen_url }) => {
  const res = await pool.query(
    `INSERT INTO productos (id_categoria, sku, nombre, descripcion, precio, stock, imagen_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [id_categoria, sku, nombre, descripcion || null, precio, stock, imagen_url || null]
  );
  return res.rows[0];
};

export const actualizarProducto = async (id, { id_categoria, nombre, descripcion, precio, stock, imagen_url }) => {
  const res = await pool.query(
    `UPDATE productos
     SET id_categoria = $1, nombre = $2, descripcion = $3, precio = $4, stock = $5, imagen_url = $6
     WHERE id_producto = $7 AND activo = TRUE RETURNING *`,
    [id_categoria, nombre, descripcion || null, precio, stock, imagen_url || null, id]
  );
  return res.rows[0];
};

export const eliminarProductoLogico = async (id) => {
  const res = await pool.query(
    'UPDATE productos SET activo = FALSE WHERE id_producto = $1 RETURNING id_producto, nombre',
    [id]
  );
  return res.rows[0];
};