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


const ESTADOS_PEDIDO = ['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];

export const obtenerPedidoPorId = async (req, res, next) => {
  try {
    const idPedido = Number(req.params.id);
    if (!Number.isInteger(idPedido) || idPedido <= 0) {
      return res.status(400).json({ error: 'El id del pedido no es válido.' });
    }

    const resultado = await pedidoModel.obtenerPedidoPorId(idPedido);
    if (!resultado) {
      return res.status(404).json({ error: 'Pedido no encontrado.' });
    }

    const esPersonal = ['ADMIN', 'GESTOR'].includes(req.usuario.rol);
    if (!esPersonal && resultado.pedido.id_cliente !== req.usuario.idCliente) {
      return res.status(403).json({ error: 'No tienes permiso para ver este pedido.' });
    }

    res.json(resultado);
  } catch (err) {
    next(err);
  }
};

export const cambiarEstadoPedido = async (req, res, next) => {
  try {
    const idPedido = Number(req.params.id);
    const estado = String(req.body.estado || '').toUpperCase();

    if (!Number.isInteger(idPedido) || idPedido <= 0) {
      return res.status(400).json({ error: 'El id del pedido no es válido.' });
    }
    if (!ESTADOS_PEDIDO.includes(estado)) {
      return res.status(400).json({ error: `Estado inválido. Use uno de: ${ESTADOS_PEDIDO.join(', ')}.` });
    }

    const pedido = await pedidoModel.actualizarEstadoPedido(idPedido, estado, req.usuario.idUsuario);
    res.json({ mensaje: `Pedido #${idPedido} actualizado a ${estado}.`, pedido });
  } catch (err) {
    next(err);
  }
};