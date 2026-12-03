import {
  obtenerCupones,
  obtenerCuponPorCodigo,
  obtenerCuponPorId,
  crearCupon,
  actualizarCupon,
  eliminarCupon,
} from '../models/cuponModel.js';

export const getCupones = async (req, res, next) => {
  try {
    const cupones = await obtenerCupones();
    res.json(cupones);
  } catch (error) {
    next(error);
  }
};

export const postValidarCupon = async (req, res, next) => {
  try {
    const { codigo, subtotal = 0 } = req.body;

    if (!codigo || String(codigo).trim() === '') {
      return res.status(400).json({ error: 'El código del cupón es obligatorio' });
    }

    const cupon = await obtenerCuponPorCodigo(codigo);

    if (!cupon || !cupon.activo) {
      return res.status(404).json({ error: 'Cupón no encontrado o inactivo' });
    }

    if (cupon.fecha_expiracion && new Date(cupon.fecha_expiracion) < new Date()) {
      return res.status(400).json({ error: 'El cupón ha expirado' });
    }

    if (
      cupon.usos_maximos !== null &&
      Number(cupon.usos_actuales || 0) >= Number(cupon.usos_maximos)
    ) {
      return res.status(400).json({ error: 'El cupón alcanzó su límite de usos' });
    }

    const montoMinimo = Number(cupon.monto_minimo || 0);
    const montoSubtotal = Number(subtotal || 0);

    if (montoSubtotal < montoMinimo) {
      return res.status(400).json({ error: `El subtotal mínimo requerido es ${montoMinimo}` });
    }

    const valor = Number(cupon.valor_descuento);
    const descuento =
      cupon.tipo_descuento === 'PORCENTAJE'
        ? Number(((montoSubtotal * valor) / 100).toFixed(2))
        : Math.min(montoSubtotal, valor);

    const totalConDescuento = Math.max(0, Number((montoSubtotal - descuento).toFixed(2)));

    res.json({
      valido: true,
      cupon,
      descuento,
      total: totalConDescuento,
    });
  } catch (error) {
    next(error);
  }
};

export const postCupon = async (req, res, next) => {
  try {
    const {
      codigo,
      tipo_descuento,
      valor_descuento,
      monto_minimo,
      fecha_expiracion,
      usos_maximos,
      activo,
    } = req.body;

    if (!codigo || !tipo_descuento || valor_descuento === undefined) {
      return res.status(400).json({
        error: 'codigo, tipo_descuento y valor_descuento son obligatorios',
      });
    }

    const existente = await obtenerCuponPorCodigo(codigo);
    if (existente) {
      return res.status(409).json({ error: 'Ya existe un cupón con ese código' });
    }

    const nuevo = await crearCupon({
      codigo,
      tipo_descuento,
      valor_descuento: Number(valor_descuento),
      monto_minimo: monto_minimo !== undefined ? Number(monto_minimo) : 0,
      fecha_expiracion: fecha_expiracion || null,
      usos_maximos: usos_maximos !== undefined ? Number(usos_maximos) : null,
      activo: activo !== undefined ? Boolean(activo) : true,
    });

    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
};

export const putCupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    const actual = await obtenerCuponPorId(id);

    if (!actual) {
      return res.status(404).json({ error: 'Cupón no encontrado' });
    }

    const actualizado = await actualizarCupon(id, req.body);
    res.json(actualizado);
  } catch (error) {
    next(error);
  }
};

export const deleteCupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    const eliminado = await eliminarCupon(id);

    if (!eliminado) {
      return res.status(404).json({ error: 'Cupón no encontrado' });
    }

    res.json({ mensaje: 'Cupón eliminado', cupon: eliminado });
  } catch (error) {
    next(error);
  }
};