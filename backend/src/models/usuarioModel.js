import pool from '../config/db.js';

export const buscarUsuarioPorEmail = async (email) => {
  const query = `
    SELECT u.id_usuario, u.email, u.password_hash, u.activo, r.nombre AS rol, c.id_cliente, c.nombre
    FROM usuarios u
    JOIN roles r ON u.id_rol = r.id_rol
    LEFT JOIN clientes c ON u.id_usuario = c.id_usuario
    WHERE u.email = $1
  `;
  const res = await pool.query(query, [email]);
  return res.rows[0];
};