import { Router } from 'express';
import * as categoriaController from '../controllers/categoriaController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', categoriaController.obtenerCategorias);
router.post('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), categoriaController.crearCategoria);
router.put('/:id', verificarToken, permitirRoles('ADMIN', 'GESTOR'), categoriaController.actualizarCategoria);
router.delete('/:id', verificarToken, permitirRoles('ADMIN', 'GESTOR'), categoriaController.eliminarCategoria);

export default router;