import * as cuponModel from '../models/cuponModel.js';
import { registrarBitacora } from '../utils/bitacora.js';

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

const TIPOS_DESCUENTO = ['PORCENTAJE', 'MONTO_FIJO'];

export const crearCupon = async (req, res, next) => {
  try {
    const { codigo, tipo_descuento, tipo, valor, fecha_expiracion, usos_maximos } = req.body;

    const codigoLimpio = String(codigo || '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(codigoLimpio)) {
      return res.status(400).json({ error: 'El código debe tener de 3 a 30 caracteres (letras, números, guion o guion bajo).' });
    }

    const tipoFinal = String(tipo_descuento || tipo || 'PORCENTAJE').toUpperCase();
    if (!TIPOS_DESCUENTO.includes(tipoFinal)) {
      return res.status(400).json({ error: 'El tipo de descuento debe ser PORCENTAJE o MONTO_FIJO.' });
    }

    const valorNumerico = Number(valor);
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      return res.status(400).json({ error: 'El valor del descuento debe ser un número mayor que cero.' });
    }
    if (tipoFinal === 'PORCENTAJE' && valorNumerico > 100) {
      return res.status(400).json({ error: 'El descuento porcentual no puede superar el 100%.' });
    }

    const fecha = new Date(`${fecha_expiracion}T00:00:00`);
    if (!fecha_expiracion || Number.isNaN(fecha.getTime())) {
      return res.status(400).json({ error: 'La fecha de expiración es obligatoria y debe ser válida.' });
    }
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (fecha < hoy) {
      return res.status(400).json({ error: 'La fecha de expiración no puede estar en el pasado.' });
    }

    let usosFinal = 100;
    if (usos_maximos !== undefined && usos_maximos !== null && usos_maximos !== '') {
      usosFinal = Number(usos_maximos);
      if (!Number.isInteger(usosFinal) || usosFinal < 1) {
        return res.status(400).json({ error: 'Los usos máximos deben ser un número entero mayor que cero.' });
      }
    }

    const cupon = await cuponModel.crearCupon({
      codigo: codigoLimpio,
      tipo_descuento: tipoFinal,
      valor: valorNumerico,
      fecha_expiracion,
      usos_maximos: usosFinal
    });
    await registrarBitacora(req.usuario.idUsuario, 'CREAR', 'cupones', `Cupón creado: ${cupon.codigo} (${cupon.tipo_descuento} ${cupon.valor})`);
    res.status(201).json({ mensaje: 'Cupón creado exitosamente', cupon });
  } catch (err) {
    next(err);
  }
};