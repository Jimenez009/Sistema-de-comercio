import * as pedidoService from '../services/pedidoService.js';

export const confirmarCompra = async (req, res, next) => {
  try {
    const pedido = await pedidoService.confirmarCompra(req.usuario, req.body);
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
    const pedidos = await pedidoService.listarMisPedidos(req.usuario);
    res.json({ pedidos });
  } catch (err) {
    next(err);
  }
};

export const obtenerTodosLosPedidos = async (req, res, next) => {
  try {
    const pedidos = await pedidoService.listarTodosLosPedidos();
    res.json({ pedidos });
  } catch (err) {
    next(err);
  }
};

export const obtenerPedidoPorId = async (req, res, next) => {
  try {
    const resultado = await pedidoService.obtenerDetallePedido(req.usuario, req.params.id);
    res.json(resultado);
  } catch (err) {
    next(err);
  }
};

export const cambiarEstadoPedido = async (req, res, next) => {
  try {
    const { idPedido, nuevoEstado, pedido } = await pedidoService.cambiarEstadoPedido(
      req.usuario,
      req.params.id,
      req.body.estado
    );
    res.json({ mensaje: `Pedido #${idPedido} actualizado a ${nuevoEstado}.`, pedido });
  } catch (err) {
    next(err);
  }
};