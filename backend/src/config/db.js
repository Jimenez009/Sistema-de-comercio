import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
pg.types.setTypeParser(1114, (valor) => new Date(`${valor.replace(' ', 'T')}Z`));

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_HOST !== 'localhost' ? { rejectUnauthorized: false } : false,
});

export default pool;