import pg from 'pg';
import { loadConfig } from '../server/config.js';
import { criarPool, migrar } from '../server/db.js';
import { criarApp } from '../server/app.js';
import { hashSenha } from '../server/auth.js';

export const DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://postgres@127.0.0.1:54329/eclipse_test';

// "PokeAPI" falsa: mesma estrutura de resposta, nomes genéricos. Conta as chamadas para provar o cache.
const ESPECIES = {
  1: { habitat: 'grassland', color: 'green' }, 2: { habitat: 'cave', color: 'purple' }, 3: { habitat: 'sea', color: 'blue' },
  4: { habitat: 'urban', color: 'red', capture_rate: 45 }, 5: { habitat: 'rare', color: 'white', legendary: true }, 6: { habitat: null, color: 'green' },
  7: { habitat: 'mountain', color: 'brown' }, 8: { habitat: 'forest', color: 'green' },
};
export function criarPokeapiFalsa() {
  const f = { chamadas: [], falhar: false };
  f.fetch = async (url) => {
    f.chamadas.push(url);
    if (f.falhar) throw new Error('rede fora do ar');
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith('/pokemon-species') && searchParams.get('limit')) {
      const results = Object.keys(ESPECIES).map((id) => ({ name: `criatura-${id}`, url: `https://pokeapi.co/api/v2/pokemon-species/${id}/` }));
      return { ok: true, status: 200, json: async () => ({ count: results.length, results }) };
    }
    const m = /\/pokemon-species\/(\d+)$/.exec(pathname);
    const e = m && ESPECIES[m[1]];
    if (!e) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ id: Number(m[1]), name: `criatura-${m[1]}`, habitat: e.habitat ? { name: e.habitat } : null, color: { name: e.color }, capture_rate: e.capture_rate ?? 255, is_legendary: !!e.legendary, is_mythical: !!e.mythical }) };
  };
  return f;
}

export async function iniciar({ vagas = 5, agoraInicial = '2026-12-21T12:00:00Z' } = {}) {
  const config = { ...loadConfig({}), databaseUrl: DATABASE_URL, vagasPorDia: vagas, segredo: 'segredo-de-teste' };
  const pool = criarPool(config);
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await migrar(pool);
  const relogio = { agora: new Date(agoraInicial) };
  const pokeapi = criarPokeapiFalsa();
  // Aleatoriedade controlável: por padrão sorteia "de verdade"; os testes podem fixar `sorte.valor`.
  const sorte = { valor: null, seq: 0 };
  const aleatorio = () => (sorte.valor ?? (((sorte.seq++ * 0.6180339887) % 1) || 0.5));
  const servidor = criarApp({ pool, config, agora: () => relogio.agora, fetchFn: pokeapi.fetch, dist: '/nao-existe', aleatorio });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;

  async function chamar(metodo, caminho, { token, corpo } = {}) {
    const r = await fetch(base + caminho, {
      method: metodo,
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = await r.text();
    let json = null;
    try { json = JSON.parse(texto); } catch { /* resposta não-JSON */ }
    return { status: r.status, json, texto, headers: r.headers };
  }

  let n = 0;
  async function criarUsuario(nome, papel = 'treinador') {
    const email = `${nome.toLowerCase()}${++n}@teste.com`;
    const senha = 'senha-segura-123';
    if (papel === 'treinador') {
      const r = await chamar('POST', '/api/auth/cadastro', { corpo: { nome, email, senha } });
      return { token: r.json.token, id: r.json.usuario.id, email, senha };
    }
    await pool.query('INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES ($1,$2,$3,$4)', [nome, email, await hashSenha(senha), papel]);
    const r = await chamar('POST', '/api/auth/login', { corpo: { email, senha } });
    return { token: r.json.token, id: r.json.usuario.id, email, senha };
  }

  /** Dá `n` capturas da espécie ao usuário (`u` = retorno de criarUsuario), direto no banco: atalho dos testes. */
  async function capturar(u, especieId, n = 1) {
    await chamar('GET', `/api/especies/${especieId}`, { token: u.token }); // garante a espécie no cache
    await pool.query(
      `INSERT INTO lumidex (usuario_id, especie_id, capturas, primeira_captura_em) VALUES ($1,$2,$3,now())
       ON CONFLICT (usuario_id, especie_id) DO UPDATE SET capturas = lumidex.capturas + $3`, [u.id, especieId, n]);
  }

  async function adicionarCriatura(token, especieId, apelido) {
    const eu = await chamar('GET', '/api/me', { token });
    await chamar('GET', `/api/especies/${especieId}`, { token }); // garante a espécie no cache
    await pool.query(
      `INSERT INTO lumidex (usuario_id, especie_id, capturas, primeira_captura_em) VALUES ($1,$2,1,now())
       ON CONFLICT (usuario_id, especie_id) DO UPDATE SET capturas = lumidex.capturas + 1`, [eu.json.usuario.id, especieId]);
    const r = await chamar('POST', '/api/time', { token, corpo: { especie_id: especieId, apelido } });
    if (r.status !== 201) throw new Error(`falha ao adicionar criatura: ${r.texto}`);
    return r.json.criatura;
  }

  const encerrar = async () => { await new Promise((ok) => servidor.close(ok)); await pool.end(); };
  return { chamar, criarUsuario, adicionarCriatura, capturar, sorte, pool, relogio, pokeapi, encerrar, config, base };
}
export { pg };
