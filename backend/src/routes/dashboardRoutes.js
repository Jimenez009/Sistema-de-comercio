import { Router } from 'express';
import { obtenerResumenDashboard } from '../controllers/dashboardController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/resumen', verificarToken, permitirRoles('ADMIN', 'GESTOR'), obtenerResumenDashboard);

export default router;