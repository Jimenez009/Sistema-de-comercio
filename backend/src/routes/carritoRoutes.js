import { Router } from 'express';
import * as carritoController from '../controllers/carritoController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', verificarToken, carritoController.obtenerCarrito);
router.post('/', verificarToken, carritoController.agregarAlCarrito);
router.put('/:id_producto', verificarToken, carritoController.actualizarCantidadCarrito);
router.delete('/:id_producto', verificarToken, carritoController.eliminarDelCarrito);

export default router;