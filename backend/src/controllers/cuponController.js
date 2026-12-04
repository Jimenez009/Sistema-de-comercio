import * as cuponModel from '../models/cuponModel.js';

export const obtenerCupones = async (req, res, next) => {
  try {
    const cupones = await cuponModel.listarCupones();
    res.json({ cupones });
  } catch (err) {
    next(err);
  }
};

export const validarCupon = async (req, res, next) => {
  try {
    const codigo = req.params.codigo || req.body.codigo;
    if (!codigo) {
      return res.status(400).json({ error: 'Debe proporcionar un código de cupón.' });
    }

    const cupon = await cuponModel.validarCuponPorCodigo(codigo);
    if (!cupon) {
      return res.status(404).json({ error: 'Cupón inválido, expirado o sin usos disponibles.' });
    }

    res.json({ mensaje: 'Cupón válido', cupon });
  } catch (err) {
    next(err);
  }
};

export const crearCupon = async (req, res, next) => {
  try {
    const { codigo, tipo_descuento, tipo, valor, fecha_expiracion, usos_maximos } = req.body;
    if (!codigo || valor === undefined) {
      return res.status(400).json({ error: 'Código y valor son obligatorios.' });
    }

    const cupon = await cuponModel.crearCupon({
      codigo,
      tipo_descuento: tipo_descuento || tipo || 'PORCENTAJE',
      valor,
      fecha_expiracion,
      usos_maximos
    });
    res.status(201).json({ mensaje: 'Cupón creado exitosamente', cupon });
  } catch (err) {
    next(err);
  }
};