import * as categoriaModel from '../models/categoriaModel.js';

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
    res.json({ mensaje: 'Categoría eliminada', categoria });
  } catch (err) {
    next(err);
  }
};