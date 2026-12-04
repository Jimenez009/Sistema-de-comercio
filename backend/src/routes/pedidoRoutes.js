import { Router } from 'express';
import * as pedidoController from '../controllers/pedidoController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/', verificarToken, pedidoController.confirmarCompra);
router.get('/mis-pedidos', verificarToken, pedidoController.obtenerMisPedidos);
router.get('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), pedidoController.obtenerTodosLosPedidos);

export default router;