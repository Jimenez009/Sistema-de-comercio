import pool from '../config/db.js';

export const listarCupones = async () => {
  const { rows } = await pool.query(
    `SELECT id_cupon, codigo, tipo_descuento, valor, fecha_expiracion, usos_maximos, usos_actuales, activo
     FROM cupones
     ORDER BY id_cupon DESC`
  );
  return rows;
};

export const validarCuponPorCodigo = async (codigo) => {
  const { rows } = await pool.query(
    `SELECT id_cupon, codigo, tipo_descuento, valor, fecha_expiracion, usos_maximos, usos_actuales, activo
     FROM cupones
     WHERE UPPER(codigo) = UPPER($1)
       AND activo = true
       AND (fecha_expiracion IS NULL OR fecha_expiracion >= CURRENT_DATE)
       AND (usos_maximos IS NULL OR usos_actuales < usos_maximos)`,
    [codigo]
  );
  return rows[0] || null;
};

export const crearCupon = async ({ codigo, tipo_descuento, valor, fecha_expiracion, usos_maximos }) => {
  const { rows } = await pool.query(
    `INSERT INTO cupones (codigo, tipo_descuento, valor, fecha_expiracion, usos_maximos, usos_actuales, activo)
     VALUES (UPPER($1), $2, $3, $4, $5, 0, true)
     RETURNING *`,
    [codigo, tipo_descuento || 'PORCENTAJE', valor, fecha_expiracion || null, usos_maximos || null]
  );
  return rows[0];
};