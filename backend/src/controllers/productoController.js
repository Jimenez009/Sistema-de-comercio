import {
  listarProductosPaginados,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProductoLogico,
} from '../models/productoModel.js';
import { registrarBitacora } from '../utils/bitacora.js';

export const getProductos = async (req, res, next) => {
  try {
    const { q, categoria, page = 1, limit = 10 } = req.query;
    const resultado = await listarProductosPaginados({
      q,
      idCategoria: categoria,
      page: Number(page),
      limit: Number(limit),
    });
    res.json(resultado);
  } catch (error) {
    next(error);
  }
};

export const getProductoDetalle = async (req, res, next) => {
  try {
    const producto = await obtenerProductoPorId(req.params.id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(producto);
  } catch (error) {
    next(error);
  }
};

export const postProducto = async (req, res, next) => {
  try {
    const { id_categoria, sku, nombre, descripcion, precio, stock, imagen_url } = req.body;
    if (!id_categoria || !sku || !nombre || precio === undefined || stock === undefined) {
      return res.status(400).json({ error: 'Faltan campos obligatorios del producto' });
    }

    const nuevo = await crearProducto({ id_categoria, sku, nombre, descripcion, precio, stock, imagen_url });
    await registrarBitacora(req.usuario.idUsuario, 'CREAR', 'productos', `Producto creado: ${nombre} (SKU: ${sku})`);
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
};

export const putProducto = async (req, res, next) => {
  try {
    const actualizado = await actualizarProducto(req.params.id, req.body);
    if (!actualizado) return res.status(404).json({ error: 'Producto no encontrado' });

    await registrarBitacora(req.usuario.idUsuario, 'ACTUALIZAR', 'productos', `Producto #${req.params.id} actualizado`);
    res.json(actualizado);
  } catch (error) {
    next(error);
  }
};

export const deleteProducto = async (req, res, next) => {
  try {
    const eliminado = await eliminarProductoLogico(req.params.id);
    if (!eliminado) return res.status(404).json({ error: 'Producto no encontrado' });

    await registrarBitacora(req.usuario.idUsuario, 'ELIMINAR', 'productos', `Producto desactivado: ${eliminado.nombre}`);
    res.json({ mensaje: 'Producto eliminado correctamente', producto: eliminado });
  } catch (error) {
    next(error);
  }
};