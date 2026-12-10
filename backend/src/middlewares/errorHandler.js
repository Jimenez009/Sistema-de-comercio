const ERRORES_POSTGRES = {
  '23505': { status: 409, mensaje: 'Ya existe un registro con ese valor.' },
  '23503': { status: 409, mensaje: 'No se puede completar la operación porque el registro está relacionado con otros datos.' },
  '23502': { status: 400, mensaje: 'Falta un campo obligatorio.' },
  '23514': { status: 400, mensaje: 'Los datos no cumplen las reglas de validación.' },
  '22P02': { status: 400, mensaje: 'Uno de los datos enviados tiene un formato inválido.' }
};

export const errorHandler = (err, req, res, next) => {
  console.error('[ERROR API]:', err);

  const errorPostgres = ERRORES_POSTGRES[err.code];
  if (errorPostgres) {
    let mensaje = errorPostgres.mensaje;
    const coincidencia = /Key \((.+?)\)=\((.+?)\)/.exec(err.detail || '');
    if (err.code === '23505' && coincidencia) {
      mensaje = `Ya existe un registro con ${coincidencia[1]} "${coincidencia[2]}".`;
    }
    return res.status(errorPostgres.status).json({ error: mensaje });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Error interno del servidor' : (err.message || 'Error en la petición'),
  });
};