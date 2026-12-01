import { Router } from 'express';
import { registrarCliente, login } from '../controllers/authController.js';

const router = Router();

router.post('/registro', registrarCliente);
router.post('/login', login);

export default router;