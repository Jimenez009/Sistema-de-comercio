import { Router } from 'express';
import pool from '../config/db.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { permitirRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get('/', verificarToken, permitirRoles('ADMIN'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT b.id_bitacora, b.accion, b.tabla_afectada, b.descripcion, b.fecha,
              COALESCE(c.nombre || ' ' || c.apellido, u.email) AS usuario,
              u.email
       FROM bitacora b
       LEFT JOIN usuarios u ON b.id_usuario = u.id_usuario
       LEFT JOIN clientes c ON u.id_usuario = c.id_usuario
       ORDER BY b.id_bitacora DESC
       LIMIT 100`
    );
    res.json({ bitacora: rows });
  } catch (err) {
    next(err);
  }
});

export default router;