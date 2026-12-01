import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { buscarUsuarioPorEmail } from '../models/usuarioModel.js';
import { registrarBitacora } from '../utils/bitacora.js';

export const registrarCliente = async (req, res, next) => {
  const { email, password, nombre, apellido, telefono, direccion, ciudad } = req.body;
  const client = await pool.connect();

  try {
    if (!email || !password || !nombre || !apellido || !direccion || !ciudad) {
      return res.status(400).json({ error: 'Todos los campos obligatorios deben completarse' });
    }

    await client.query('BEGIN');

    const existe = await client.query('SELECT id_usuario FROM usuarios WHERE email = $1', [email]);
    if (existe.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'El correo electrónico ya está registrado' });
    }

    const rolRes = await client.query("SELECT id_rol FROM roles WHERE nombre = 'CLIENTE'");
    const idRolCliente = rolRes.rows[0].id_rol;

    const passwordHash = await bcrypt.hash(password, 10);
    const userRes = await client.query(
      'INSERT INTO usuarios (id_rol, email, password_hash) VALUES ($1, $2, $3) RETURNING id_usuario',
      [idRolCliente, email, passwordHash]
    );
    const idUsuario = userRes.rows[0].id_usuario;

    const clienteRes = await client.query(
      `INSERT INTO clientes (id_usuario, nombre, apellido, telefono, direccion, ciudad)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id_cliente`,
      [idUsuario, nombre, apellido, telefono || null, direccion, ciudad]
    );
    const idCliente = clienteRes.rows[0].id_cliente;

    await client.query('INSERT INTO carritos (id_cliente) VALUES ($1)', [idCliente]);
    await registrarBitacora(idUsuario, 'REGISTRO', 'usuarios', `Nuevo cliente registrado: ${email}`, client);

    await client.query('COMMIT');
    res.status(201).json({ mensaje: 'Cliente registrado exitosamente', idUsuario, idCliente });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

export const login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ error: 'Debe ingresar correo y contraseña' });
    }

    const usuario = await buscarUsuarioPorEmail(email);
    if (!usuario) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    if (!usuario.activo) {
      return res.status(403).json({ error: 'La cuenta se encuentra desactivada' });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValido) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      {
        idUsuario: usuario.id_usuario,
        idCliente: usuario.id_cliente || null,
        rol: usuario.rol,
        email: usuario.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    await registrarBitacora(usuario.id_usuario, 'LOGIN', 'usuarios', 'Inicio de sesión exitoso');

    res.json({
      token,
      usuario: {
        idUsuario: usuario.id_usuario,
        idCliente: usuario.id_cliente,
        nombre: usuario.nombre || usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    next(error);
  }
};