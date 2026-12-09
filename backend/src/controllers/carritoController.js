import * as carritoModel from '../models/carritoModel.js';

function validarCliente(req, res) {
  if (!req.usuario || !req.usuario.idCliente) {
    res.status(400).json({
      error: 'Este usuario no tiene un perfil de cliente asociado.'
    });
    return false;
  }

  return true;
}

function validarIdProducto(id) {
  const numero = Number(id);
  return Number.isInteger(numero) && numero > 0;
}

export const obtenerCarrito = async (req, res, next) => {
  try {
    if (!validarCliente(req, res)) return;

    const carrito = await carritoModel.obtenerItemsCarrito(
      req.usuario.idCliente
    );

    res.json(carrito);

  } catch (err) {
    next(err);
  }
};

export const agregarAlCarrito = async (req, res, next) => {
  try {
    if (!validarCliente(req, res)) return;

    const { id_producto, cantidad = 1 } = req.body;

    if (!validarIdProducto(id_producto)) {
      return res.status(400).json({
        error: 'El identificador del producto no es válido.'
      });
    }

    const cantidadNumerica = Number(cantidad);

    if (!Number.isInteger(cantidadNumerica) || cantidadNumerica <= 0) {
      return res.status(400).json({
        error: 'La cantidad debe ser un número entero mayor que cero.'
      });
    }

    const item = await carritoModel.agregarItem(
      req.usuario.idCliente,
      Number(id_producto),
      cantidadNumerica
    );

    res.status(201).json({
      mensaje: 'Producto agregado al carrito',
      item
    });

  } catch (err) {
    next(err);
  }
};

export const actualizarCantidadCarrito = async (req, res, next) => {
  try {
    if (!validarCliente(req, res)) return;

    const { id_producto } = req.params;
    const { cantidad } = req.body;

    if (!validarIdProducto(id_producto)) {
      return res.status(400).json({
        error: 'El identificador del producto no es válido.'
      });
    }

    const cantidadNumerica = Number(cantidad);

    if (!Number.isInteger(cantidadNumerica) || cantidadNumerica <= 0) {
      return res.status(400).json({
        error: 'La cantidad debe ser un número entero mayor que cero.'
      });
    }

    const item = await carritoModel.actualizarCantidad(
      req.usuario.idCliente,
      Number(id_producto),
      cantidadNumerica
    );

    if (!item) {
      return res.status(404).json({
        error: 'El producto no se encuentra en el carrito.'
      });
    }

    res.json({
      mensaje: 'Carrito actualizado',
      item
    });

  } catch (err) {
    next(err);
  }
};

export const eliminarDelCarrito = async (req, res, next) => {
  try {
    if (!validarCliente(req, res)) return;

    const { id_producto } = req.params;

    if (!validarIdProducto(id_producto)) {
      return res.status(400).json({
        error: 'El identificador del producto no es válido.'
      });
    }

    await carritoModel.eliminarItem(
      req.usuario.idCliente,
      Number(id_producto)
    );

    res.json({
      mensaje: 'Producto eliminado del carrito'
    });

  } catch (err) {
    next(err);
  }
};
