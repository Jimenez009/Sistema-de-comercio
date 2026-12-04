import { Router } from 'express';
import * as cuponController from '../controllers/cuponController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), cuponController.obtenerCupones);
router.get('/validar/:codigo', verificarToken, cuponController.validarCupon);
router.post('/validar', verificarToken, cuponController.validarCupon);
router.post('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), cuponController.crearCupon);

export default router;