import * as pedidoModel from '../models/pedidoModel.js';

export const confirmarCompra = async (req, res, next) => {
  try {
    if (!req.usuario.idCliente) {
      return res.status(400).json({ error: 'Solo los perfiles de cliente pueden realizar compras.' });
    }
    const { codigo_cupon, metodo_pago, direccion_envio } = req.body;

    const pedido = await pedidoModel.crearPedidoTransaccion({
      idUsuario: req.usuario.idUsuario,
      idCliente: req.usuario.idCliente,
      codigoCupon: codigo_cupon,
      metodoPago: metodo_pago,
      direccionEnvio: direccion_envio
    });

    res.status(201).json({
      mensaje: 'Compra confirmada exitosamente',
      pedido
    });
  } catch (err) {
    next(err);
  }
};

export const obtenerMisPedidos = async (req, res, next) => {
  try {
    const pedidos = await pedidoModel.listarPedidosPorCliente(req.usuario.idCliente);
    res.json({ pedidos });
  } catch (err) {
    next(err);
  }
};

export const obtenerTodosLosPedidos = async (req, res, next) => {
  try {
    const pedidos = await pedidoModel.listarTodosLosPedidos();
    res.json({ pedidos });
  } catch (err) {
    next(err);
  }
};