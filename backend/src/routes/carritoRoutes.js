import { Router } from 'express';
import {
  getCarrito,
  postItemCarrito,
  putItemCarrito,
  deleteItemCarrito,
  vaciarCarrito,
} from '../controllers/carritoController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(verificarToken);

router.get('/', getCarrito);
router.post('/items', postItemCarrito);
router.put('/items/:itemId', putItemCarrito);
router.delete('/items/:itemId', deleteItemCarrito);
router.delete('/', vaciarCarrito);

export default router;