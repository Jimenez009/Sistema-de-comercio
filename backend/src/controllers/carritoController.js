import * as carritoModel from '../models/carritoModel.js';

export const obtenerCarrito = async (req, res, next) => {
  try {
    if (!req.usuario.idCliente) {
      return res.status(400).json({ error: 'Este usuario no tiene un perfil de cliente asociado.' });
    }
    const carrito = await carritoModel.obtenerItemsCarrito(req.usuario.idCliente);
    res.json(carrito);
  } catch (err) {
    next(err);
  }
};

export const agregarAlCarrito = async (req, res, next) => {
  try {
    const { id_producto, cantidad = 1 } = req.body;
    if (!id_producto) {
      return res.status(400).json({ error: 'El campo id_producto es obligatorio.' });
    }
    const item = await carritoModel.agregarItem(
      req.usuario.idCliente,
      Number(id_producto),
      Number(cantidad)
    );
    res.status(201).json({ mensaje: 'Producto agregado al carrito', item });
  } catch (err) {
    next(err);
  }
};

export const actualizarCantidadCarrito = async (req, res, next) => {
  try {
    const { id_producto } = req.params;
    const { cantidad } = req.body;
    const item = await carritoModel.actualizarCantidad(
      req.usuario.idCliente,
      Number(id_producto),
      Number(cantidad)
    );
    res.json({ mensaje: 'Carrito actualizado', item });
  } catch (err) {
    next(err);
  }
};

export const eliminarDelCarrito = async (req, res, next) => {
  try {
    const { id_producto } = req.params;
    await carritoModel.eliminarItem(req.usuario.idCliente, Number(id_producto));
    res.json({ mensaje: 'Producto eliminado del carrito' });
  } catch (err) {
    next(err);
  }
};