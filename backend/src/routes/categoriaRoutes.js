import { Router } from 'express';
import { listarCategorias, registrarCategoria } from '../controllers/categoriaController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', listarCategorias);
router.post('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), registrarCategoria);

export default router;