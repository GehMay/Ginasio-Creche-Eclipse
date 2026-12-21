import { loadConfig } from './config.js';
import { criarPool, migrar } from './db.js';
import { criarApp } from './app.js';
import { garantirLider, SENHA_MIN_LIDER } from './bootstrap.js';

const config = loadConfig();
if (config.producao && config.segredo.startsWith('dev-')) {
  console.error('Defina SESSION_SECRET em produção.');
  process.exit(1);
}

const pool = criarPool(config);
await migrar(pool);

// Cria a conta da Líder na primeira execução (única conta com poderes totais).
const lider = await garantirLider(pool, config);
const AVISOS = {
  incompleto: 'LIDER_EMAIL e LIDER_SENHA precisam ser definidos juntos: a conta da Líder não foi criada.',
  senha_fraca: `LIDER_SENHA precisa ter ao menos ${SENHA_MIN_LIDER} caracteres: a conta da Líder não foi criada.`,
  email_ocupado: 'LIDER_EMAIL já pertence a uma conta que não é a da Líder: nada foi alterado.',
};
if (AVISOS[lider.estado]) {
  console.error(AVISOS[lider.estado]);
  if (config.producao) process.exit(1);
}

const servidor = criarApp({ pool, config });
servidor.listen(config.port, () => console.log(`Ginásio & Creche Eclipse em http://localhost:${config.port}`));

const encerrar = () => servidor.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGTERM', encerrar);
process.on('SIGINT', encerrar);
