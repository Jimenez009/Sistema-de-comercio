import { Router } from 'express';
import {
  postPedido,
  getMisPedidos,
  getPedidos,
  getPedidoDetalle,
  putEstadoPedido,
} from '../controllers/pedidoController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(verificarToken);

router.post('/', postPedido);
router.get('/mios', getMisPedidos);
router.get('/', permitirRoles('ADMIN', 'GESTOR'), getPedidos);
router.get('/:id', getPedidoDetalle);
router.put('/:id/estado', permitirRoles('ADMIN', 'GESTOR'), putEstadoPedido);

export default router;