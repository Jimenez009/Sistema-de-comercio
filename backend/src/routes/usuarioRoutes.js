import { Router } from 'express';
import * as usuarioController from '../controllers/usuarioController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/perfil', verificarToken, usuarioController.obtenerPerfil);
router.put('/perfil', verificarToken, usuarioController.actualizarPerfil);
router.get('/', verificarToken, permitirRoles('ADMIN'), usuarioController.listarUsuarios);

export default router;