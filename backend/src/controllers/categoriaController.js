import * as categoriaModel from '../models/categoriaModel.js';
import { registrarBitacora } from '../utils/bitacora.js';

export const obtenerCategorias = async (req, res, next) => {
  try {
    const categorias = await categoriaModel.obtenerTodas();
    res.json({ categorias });
  } catch (err) {
    next(err);
  }
};

export const crearCategoria = async (req, res, next) => {
  try {
    const { nombre, descripcion } = req.body;
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
    }
    const categoria = await categoriaModel.crear({ nombre, descripcion });
    await registrarBitacora(req.usuario.idUsuario, 'CREAR', 'categorias', `Categoría creada: ${categoria.nombre}`);
    res.status(201).json({ mensaje: 'Categoría creada', categoria });
  } catch (err) {
    next(err);
  }
};

export const actualizarCategoria = async (req, res, next) => {
  try {
    const categoria = await categoriaModel.actualizar(req.params.id, req.body);
    if (!categoria) {
      return res.status(404).json({ error: 'Categoría no encontrada.' });
    }
    await registrarBitacora(req.usuario.idUsuario, 'ACTUALIZAR', 'categorias', `Categoría #${categoria.id_categoria} actualizada: ${categoria.nombre}`);
    res.json({ mensaje: 'Categoría actualizada', categoria });
  } catch (err) {
    next(err);
  }
};

export const eliminarCategoria = async (req, res, next) => {
  try {
    const categoria = await categoriaModel.eliminar(req.params.id);
    if (!categoria) {
      return res.status(404).json({ error: 'Categoría no encontrada.' });
    }
    await registrarBitacora(req.usuario.idUsuario, 'ELIMINAR', 'categorias', `Categoría #${categoria.id_categoria} eliminada: ${categoria.nombre}`);
    res.json({ mensaje: 'Categoría eliminada', categoria });
  } catch (err) {
    next(err);
  }
};