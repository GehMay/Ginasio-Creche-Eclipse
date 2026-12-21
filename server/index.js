import { loadConfig } from './config.js';
import { criarPool, migrar } from './db.js';
import { criarApp } from './app.js';
import { hashSenha } from './auth.js';

const config = loadConfig();
if (config.producao && config.segredo.startsWith('dev-')) {
  console.error('Defina SESSION_SECRET em produção.');
  process.exit(1);
}

const pool = criarPool(config);
await migrar(pool);

// Cria a conta da Líder na primeira execução, se as variáveis estiverem definidas.
if (config.liderEmail && config.liderSenha) {
  await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES ('Selene', $1, $2, 'lider') ON CONFLICT (lower(email)) DO NOTHING`,
    [config.liderEmail.toLowerCase(), await hashSenha(config.liderSenha)]);
}

const servidor = criarApp({ pool, config });
servidor.listen(config.port, () => console.log(`Ginásio & Creche Eclipse em http://localhost:${config.port}`));

const encerrar = () => servidor.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGTERM', encerrar);
process.on('SIGINT', encerrar);
