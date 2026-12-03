import { Router } from 'express';
import {
  getCupones,
  postValidarCupon,
  postCupon,
  putCupon,
  deleteCupon,
} from '../controllers/cuponController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/validar', verificarToken, postValidarCupon);
router.get('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), getCupones);
router.post('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), postCupon);
router.put('/:id', verificarToken, permitirRoles('ADMIN', 'GESTOR'), putCupon);
router.delete('/:id', verificarToken, permitirRoles('ADMIN'), deleteCupon);

export default router;