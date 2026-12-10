import * as pedidoModel from '../models/pedidoModel.js';

const METODOS_PAGO = ['TARJETA', 'TRANSFERENCIA', 'BILLETERA'];
const ESTADOS_PEDIDO = ['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];
const ROLES_PERSONAL = ['ADMIN', 'GESTOR'];

const crearError = (status, message) => ({ status, message });

const validarIdPedido = (id) => {
  const idPedido = Number(id);
  if (!Number.isInteger(idPedido) || idPedido <= 0) {
    throw crearError(400, 'El id del pedido no es válido.');
  }
  return idPedido;
};

export const confirmarCompra = async (usuario, datos = {}) => {
  if (!usuario.idCliente) {
    throw crearError(400, 'Solo los perfiles de cliente pueden realizar compras.');
  }

  const metodoPago = String(datos.metodo_pago || 'TARJETA').toUpperCase();
  if (!METODOS_PAGO.includes(metodoPago)) {
    throw crearError(400, `Método de pago inválido. Use uno de: ${METODOS_PAGO.join(', ')}.`);
  }

  const codigoCupon = datos.codigo_cupon ? String(datos.codigo_cupon).trim() : null;
  const direccionEnvio = datos.direccion_envio ? String(datos.direccion_envio).trim() : null;

  return pedidoModel.crearPedidoTransaccion({
    idUsuario: usuario.idUsuario,
    idCliente: usuario.idCliente,
    codigoCupon: codigoCupon || null,
    metodoPago,
    direccionEnvio: direccionEnvio || null
  });
};

export const listarMisPedidos = async (usuario) => {
  if (!usuario.idCliente) {
    throw crearError(400, 'Este usuario no tiene un perfil de cliente asociado.');
  }
  return pedidoModel.listarPedidosPorCliente(usuario.idCliente);
};

export const listarTodosLosPedidos = async () => {
  return pedidoModel.listarTodosLosPedidos();
};

export const obtenerDetallePedido = async (usuario, id) => {
  const idPedido = validarIdPedido(id);

  const resultado = await pedidoModel.obtenerPedidoPorId(idPedido);
  if (!resultado) {
    throw crearError(404, 'Pedido no encontrado.');
  }

  const esPersonal = ROLES_PERSONAL.includes(usuario.rol);
  if (!esPersonal && resultado.pedido.id_cliente !== usuario.idCliente) {
    throw crearError(403, 'No tienes permiso para ver este pedido.');
  }

  return resultado;
};

export const cambiarEstadoPedido = async (usuario, id, estado) => {
  const idPedido = validarIdPedido(id);
  const nuevoEstado = String(estado || '').toUpperCase();

  if (!ESTADOS_PEDIDO.includes(nuevoEstado)) {
    throw crearError(400, `Estado inválido. Use uno de: ${ESTADOS_PEDIDO.join(', ')}.`);
  }

  const pedido = await pedidoModel.actualizarEstadoPedido(idPedido, nuevoEstado, usuario.idUsuario);
  return { idPedido, nuevoEstado, pedido };
};