import { Router } from 'express';
import { generarReporteVentasPDF, generarReporteVentasExcel } from '../controllers/reporteController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/ventas/pdf', verificarToken, permitirRoles('ADMIN'), generarReporteVentasPDF);
router.get('/ventas/excel', verificarToken, permitirRoles('ADMIN'), generarReporteVentasExcel);

export default router;