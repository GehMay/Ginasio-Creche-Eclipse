import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarRoteador } from './router.js';
import { enviarJson, lerJson, erro, HttpError } from './http.js';
import { verificarToken } from './auth.js';
import { criarServicoEspecies } from './services/especies.js';
import { diaLocal } from './rules/desafios.js';
import * as rAuth from './routes/auth.js';
import * as rTime from './routes/time.js';
import * as rCreche from './routes/creche.js';
import * as rDesafios from './routes/desafios.js';
import * as rPainel from './routes/painel.js';
import * as rCaptura from './routes/captura.js';
import * as rLendas from './routes/lendas.js';

const DIST = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const TIPOS_MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };

const CABECALHOS_SEGURANCA = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
};

/** Cria o servidor HTTP. `agora` e `fetchFn` são injetáveis para os testes. */
export function criarApp({ pool, config, agora = () => new Date(), fetchFn = fetch, dist = DIST, aleatorio = () => randomBytes(4).readUInt32BE() / 2 ** 32 }) {
  const especies = criarServicoEspecies({ pool, config, fetchFn, agora });
  const router = criarRoteador();
  const ctx = { pool, config, especies, aleatorio };
  for (const m of [rAuth, rTime, rCreche, rDesafios, rPainel, rCaptura, rLendas]) m.registrar(router, ctx);

  async function usuarioDoToken(req) {
    const h = req.headers.authorization ?? '';
    const payload = h.startsWith('Bearer ') ? verificarToken(h.slice(7), config.segredo, agora()) : null;
    if (!payload) return null;
    const { rows: [u] } = await pool.query('SELECT id, nome, email, papel, tema FROM usuarios WHERE id = $1', [payload.sub]);
    return u ?? null;
  }

  async function api(req, res, url) {
    const rota = router.resolver(req.method, url.pathname);
    if (rota.naoEncontrado) throw erro(404, 'rota_nao_encontrada', 'Rota não encontrada.');
    if (rota.metodoNaoPermitido) throw erro(405, 'metodo_nao_permitido', 'Método não permitido.');
    const { handler, opts, params } = rota;

    let user = null;
    if (opts.auth) {
      user = await usuarioDoToken(req);
      if (!user) throw erro(401, 'nao_autenticado', 'Entre na sua conta para continuar.');
      if (opts.papeis && !opts.papeis.includes(user.papel)) throw erro(403, 'sem_permissao', 'Você não tem permissão para isso.');
    }
    const body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) ? await lerJson(req) : {};
    const now = agora();
    const resultado = await handler({
      req, params, query: url.searchParams, body, user, agora: now, hoje: diaLocal(now.toISOString()),
      ip: req.socket.remoteAddress ?? '?',
    });
    if (Array.isArray(resultado)) enviarJson(res, resultado[0], resultado[1]);
    else enviarJson(res, 200, resultado);
  }

  async function estatico(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw erro(405, 'metodo_nao_permitido', 'Método não permitido.');
    let alvo = resolve(join(dist, normalize(decodeURIComponent(url.pathname))));
    if (alvo !== dist && !alvo.startsWith(dist + sep)) throw erro(403, 'proibido', 'Acesso negado.');
    let info = await stat(alvo).catch(() => null);
    if (!info || info.isDirectory()) { alvo = join(dist, 'index.html'); info = await stat(alvo).catch(() => null); } // fallback do React Router
    if (!info) throw erro(404, 'sem_build', 'Front-end não compilado. Rode "npm run build".');
    const corpo = await readFile(alvo);
    const hashed = alvo.includes(`${sep}assets${sep}`);
    res.writeHead(200, {
      'Content-Type': TIPOS_MIME[extname(alvo)] ?? 'application/octet-stream',
      'Content-Length': corpo.length,
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : corpo);
  }

  return createServer(async (req, res) => {
    for (const [k, v] of Object.entries(CABECALHOS_SEGURANCA)) res.setHeader(k, v);
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/saude') return enviarJson(res, 200, { ok: true });
      if (url.pathname.startsWith('/api/')) await api(req, res, url);
      else await estatico(req, res, url);
    } catch (e) {
      if (res.headersSent) return res.end();
      if (e instanceof HttpError) return enviarJson(res, e.status, { erro: { codigo: e.codigo, mensagem: e.message } });
      if (e?.code === '23505') return enviarJson(res, 409, { erro: { codigo: 'conflito', mensagem: 'Esse registro já existe.' } });
      console.error(e);
      enviarJson(res, 500, { erro: { codigo: 'erro_interno', mensagem: 'Algo deu errado. Tente novamente.' } });
    }
  });
}
