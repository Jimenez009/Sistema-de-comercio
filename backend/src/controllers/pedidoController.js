import { crearPedidoDesdeCarrito } from '../services/pedidoService.js';
import {
  obtenerPedidosPorUsuario,
  obtenerTodosLosPedidos,
  obtenerPedidoPorId,
  actualizarEstadoPedido,
} from '../models/pedidoModel.js';

export const postPedido = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    const { codigo_cupon, direccion_envio } = req.body;

    const pedido = await crearPedidoDesdeCarrito({
      usuarioId,
      codigoCupon: codigo_cupon,
      direccionEnvio: direccion_envio,
    });

    res.status(201).json(pedido);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
};

export const getMisPedidos = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    const pedidos = await obtenerPedidosPorUsuario(usuarioId);
    res.json(pedidos);
  } catch (error) {
    next(error);
  }
};

export const getPedidos = async (req, res, next) => {
  try {
    const pedidos = await obtenerTodosLosPedidos();
    res.json(pedidos);
  } catch (error) {
    next(error);
  }
};

export const getPedidoDetalle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pedido = await obtenerPedidoPorId(id);

    if (!pedido) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    const esAdmin = ['ADMIN', 'GESTOR'].includes(req.usuario.rol);
    if (!esAdmin && pedido.usuario_id !== req.usuario.id) {
      return res.status(403).json({ error: 'No autorizado para ver este pedido' });
    }

    res.json(pedido);
  } catch (error) {
    next(error);
  }
};

export const putEstadoPedido = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!estado) {
      return res.status(400).json({ error: 'El estado es obligatorio' });
    }

    const actualizado = await actualizarEstadoPedido(id, estado);

    if (!actualizado) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    res.json(actualizado);
  } catch (error) {
    next(error);
  }
};