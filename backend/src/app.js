import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import pool from './config/db.js';
import { errorHandler } from './middlewares/errorHandler.js';

dotenv.config();
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Ruta de prueba para verificar conexión con PostgreSQL
app.get('/api/health', async (req, res, next) => {
  try {
    const dbRes = await pool.query('SELECT NOW() AS hora_servidor, current_database() AS base_datos');
    res.json({
      status: 'OK',
      mensaje: 'API REST E-Commerce operativa',
      postgresql: dbRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado' });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});