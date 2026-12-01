import pool from '../config/db.js';

export const registrarBitacora = async (idUsuario, accion, tablaAfectada, descripcion, dbClient = pool) => {
  await dbClient.query(
    `INSERT INTO bitacora (id_usuario, accion, tabla_afectada, descripcion)
     VALUES ($1, $2, $3, $4)`,
    [idUsuario, accion, tablaAfectada, descripcion]
  );
};