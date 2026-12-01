import { Router } from 'express';
import {
  getProductos,
  getProductoDetalle,
  postProducto,
  putProducto,
  deleteProducto,
} from '../controllers/productoController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', getProductos);
router.get('/:id', getProductoDetalle);
router.post('/', verificarToken, permitirRoles('ADMIN', 'GESTOR'), postProducto);
router.put('/:id', verificarToken, permitirRoles('ADMIN', 'GESTOR'), putProducto);
router.delete('/:id', verificarToken, permitirRoles('ADMIN'), deleteProducto);

export default router;