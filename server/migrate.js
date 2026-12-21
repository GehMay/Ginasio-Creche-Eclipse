import { loadConfig } from './config.js';
import { criarPool, migrar } from './db.js';

const pool = criarPool(loadConfig());
await migrar(pool);
await pool.end();
console.log('Esquema aplicado.');
