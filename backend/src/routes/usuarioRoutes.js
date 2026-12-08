import { Router } from 'express';
import * as usuarioController from '../controllers/usuarioController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

// Consultar perfil: solamente clientes
router.get(
    '/perfil',
    verificarToken,
    permitirRoles('CLIENTE'),
    usuarioController.obtenerPerfil
);

// Actualizar perfil: solamente clientes
router.put(
    '/perfil',
    verificarToken,
    permitirRoles('CLIENTE'),
    usuarioController.actualizarPerfil
);

// Listar usuarios: solamente administradores
router.get(
    '/',
    verificarToken,
    permitirRoles('ADMIN'),
    usuarioController.listarUsuarios
);

export default router;
