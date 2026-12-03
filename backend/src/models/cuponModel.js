import pool from '../config/db.js';

export const obtenerCupones = async () => {
  const { rows } = await pool.query(
    'SELECT * FROM cupones ORDER BY id DESC'
  );
  return rows;
};

export const obtenerCuponPorCodigo = async (codigo) => {
  const { rows } = await pool.query(
    'SELECT * FROM cupones WHERE UPPER(codigo) = UPPER($1) LIMIT 1',
    [codigo.trim()]
  );
  return rows[0] || null;
};

export const obtenerCuponPorId = async (id) => {
  const { rows } = await pool.query(
    'SELECT * FROM cupones WHERE id = $1 LIMIT 1',
    [id]
  );
  return rows[0] || null;
};

export const crearCupon = async ({
  codigo,
  tipo_descuento,
  valor_descuento,
  monto_minimo = 0,
  fecha_expiracion = null,
  usos_maximos = null,
  activo = true,
}) => {
  const { rows } = await pool.query(
    `INSERT INTO cupones (
      codigo,
      tipo_descuento,
      valor_descuento,
      monto_minimo,
      fecha_expiracion,
      usos_maximos,
      usos_actuales,
      activo
    )
    VALUES (UPPER($1), $2, $3, $4, $5, $6, 0, $7)
    RETURNING *`,
    [
      codigo.trim(),
      tipo_descuento,
      valor_descuento,
      monto_minimo,
      fecha_expiracion,
      usos_maximos,
      activo,
    ]
  );
  return rows[0];
};

export const actualizarCupon = async (id, campos) => {
  const {
    codigo,
    tipo_descuento,
    valor_descuento,
    monto_minimo,
    fecha_expiracion,
    usos_maximos,
    activo,
  } = campos;

  const { rows } = await pool.query(
    `UPDATE cupones
     SET
       codigo = COALESCE(UPPER($1), codigo),
       tipo_descuento = COALESCE($2, tipo_descuento),
       valor_descuento = COALESCE($3, valor_descuento),
       monto_minimo = COALESCE($4, monto_minimo),
       fecha_expiracion = COALESCE($5, fecha_expiracion),
       usos_maximos = COALESCE($6, usos_maximos),
       activo = COALESCE($7, activo)
     WHERE id = $8
     RETURNING *`,
    [
      codigo ? codigo.trim() : null,
      tipo_descuento ?? null,
      valor_descuento ?? null,
      monto_minimo ?? null,
      fecha_expiracion ?? null,
      usos_maximos ?? null,
      activo ?? null,
      id,
    ]
  );
  return rows[0] || null;
};

export const incrementarUsoCupon = async (id, client = pool) => {
  const { rows } = await client.query(
    `UPDATE cupones
     SET usos_actuales = COALESCE(usos_actuales, 0) + 1
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return rows[0] || null;
};

export const eliminarCupon = async (id) => {
  const { rows } = await pool.query(
    'DELETE FROM cupones WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
};