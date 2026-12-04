import pool from '../config/db.js';

export const obtenerPerfil = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id_usuario, u.email, r.nombre AS rol,
              c.id_cliente, c.nombre, c.apellido, c.telefono, c.direccion, c.ciudad
       FROM usuarios u
       INNER JOIN roles r ON u.id_rol = r.id_rol
       LEFT JOIN clientes c ON u.id_usuario = c.id_usuario
       WHERE u.id_usuario = $1`,
      [req.usuario.idUsuario]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

export const actualizarPerfil = async (req, res, next) => {
  const { nombre, apellido, telefono, direccion, ciudad } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE clientes
       SET nombre = COALESCE($1, nombre),
           apellido = COALESCE($2, apellido),
           telefono = COALESCE($3, telefono),
           direccion = COALESCE($4, direccion),
           ciudad = COALESCE($5, ciudad)
       WHERE id_usuario = $6
       RETURNING *`,
      [nombre, apellido, telefono, direccion, ciudad, req.usuario.idUsuario]
    );

    if (rows.length === 0) {
      const insertRes = await pool.query(
        `INSERT INTO clientes (id_usuario, nombre, apellido, telefono, direccion, ciudad)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [req.usuario.idUsuario, nombre || '', apellido || '', telefono || '', direccion || '', ciudad || '']
      );
      return res.json({ mensaje: 'Perfil actualizado correctamente', perfil: insertRes.rows[0] });
    }

    res.json({ mensaje: 'Perfil actualizado correctamente', perfil: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const listarUsuarios = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id_usuario, c.nombre, c.apellido, u.email, u.activo, r.nombre AS rol
       FROM usuarios u
       INNER JOIN roles r ON u.id_rol = r.id_rol
       LEFT JOIN clientes c ON u.id_usuario = c.id_usuario
       ORDER BY u.id_usuario ASC`
    );
    res.json({ usuarios: rows });
  } catch (err) {
    next(err);
  }
};