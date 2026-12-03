import pool from '../config/db.js';
import {
  obtenerCarritoPorUsuario,
  obtenerOCrearCarrito,
  buscarItemCarrito,
  agregarItemCarrito,
  actualizarCantidadItem,
  eliminarItemCarrito,
  vaciarCarritoPorUsuario,
} from '../models/carritoModel.js';

export const getCarrito = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    await obtenerOCrearCarrito(usuarioId);
    const filas = await obtenerCarritoPorUsuario(usuarioId);

    const items = filas
      .filter((row) => row.item_id !== null)
      .map((row) => ({
        id: row.item_id,
        producto_id: row.producto_id,
        nombre: row.nombre,
        precio: Number(row.precio),
        stock: row.stock,
        imagen_url: row.imagen_url,
        cantidad: row.cantidad,
        subtotal: Number(row.subtotal),
      }));

    const total = items.reduce((acc, item) => acc + item.subtotal, 0);

    res.json({
      items,
      total,
    });
  } catch (error) {
    next(error);
  }
};

export const postItemCarrito = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    const { producto_id, cantidad = 1 } = req.body;

    if (!producto_id || Number(cantidad) < 1) {
      return res.status(400).json({ error: 'producto_id y cantidad válida son obligatorios' });
    }

    const prodRes = await pool.query(
      'SELECT id, stock FROM productos WHERE id = $1 LIMIT 1',
      [producto_id]
    );

    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const producto = prodRes.rows[0];
    const carrito = await obtenerOCrearCarrito(usuarioId);
    const existente = await buscarItemCarrito(carrito.id, producto_id);
    const nuevaCantidad = existente ? existente.cantidad + Number(cantidad) : Number(cantidad);

    if (nuevaCantidad > producto.stock) {
      return res.status(400).json({ error: 'Stock insuficiente para la cantidad solicitada' });
    }

    const item = existente
      ? await actualizarCantidadItem(existente.id, usuarioId, nuevaCantidad)
      : await agregarItemCarrito(carrito.id, producto_id, nuevaCantidad);

    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
};

export const putItemCarrito = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    const { itemId } = req.params;
    const { cantidad } = req.body;

    if (!cantidad || Number(cantidad) < 1) {
      return res.status(400).json({ error: 'La cantidad debe ser mayor a 0' });
    }

    const itemActual = await actualizarCantidadItem(itemId, usuarioId, Number(cantidad));

    if (!itemActual) {
      return res.status(404).json({ error: 'Ítem no encontrado en el carrito' });
    }

    res.json(itemActual);
  } catch (error) {
    next(error);
  }
};

export const deleteItemCarrito = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    const { itemId } = req.params;

    const eliminado = await eliminarItemCarrito(itemId, usuarioId);

    if (!eliminado) {
      return res.status(404).json({ error: 'Ítem no encontrado en el carrito' });
    }

    res.json({ mensaje: 'Producto eliminado del carrito', item: eliminado });
  } catch (error) {
    next(error);
  }
};

export const vaciarCarrito = async (req, res, next) => {
  try {
    const usuarioId = req.usuario.id;
    await vaciarCarritoPorUsuario(usuarioId);
    res.json({ mensaje: 'Carrito vaciado correctamente' });
  } catch (error) {
    next(error);
  }
};