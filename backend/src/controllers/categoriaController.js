import { obtenerCategorias, crearCategoria } from '../models/categoriaModel.js';
import { registrarBitacora } from '../utils/bitacora.js';

export const listarCategorias = async (req, res, next) => {
  try {
    const categorias = await obtenerCategorias();
    res.json(categorias);
  } catch (error) {
    next(error);
  }
};

export const registrarCategoria = async (req, res, next) => {
  try {
    const { nombre, descripcion } = req.body;
    if (!nombre) return res.status(400).json({ error: 'El nombre de la categoría es obligatorio' });

    const categoria = await crearCategoria({ nombre, descripcion });
    await registrarBitacora(req.usuario.idUsuario, 'CREAR', 'categorias', `Categoría creada: ${nombre}`);
    res.status(201).json(categoria);
  } catch (error) {
    next(error);
  }
};