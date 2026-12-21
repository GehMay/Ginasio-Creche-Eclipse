import { derivarTipo } from '../rules/tipos.js';
import { erro } from '../http.js';
import { nomeOriginal } from '../rules/nomes.js';
import { classificar } from '../rules/captura.js';

const DIA = 86400000;
const CATALOGO_TTL = 7 * DIA;
const ESPECIE_TTL = 30 * DIA;

/**
 * Consulta a PokeAPI e guarda o resultado no PostgreSQL (cache).
 * `fetchFn` e `agora` são injetáveis para facilitar os testes.
 */
export function criarServicoEspecies({ pool, config, fetchFn = fetch, agora = () => new Date() }) {
  async function pegarJson(caminho) {
    let r;
    try {
      r = await fetchFn(`${config.pokeapi}${caminho}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    } catch {
      throw erro(502, 'pokeapi_indisponivel', 'Não foi possível consultar a PokeAPI agora.');
    }
    if (r.status === 404) throw erro(404, 'especie_nao_encontrada', 'Espécie não encontrada.');
    if (!r.ok) throw erro(502, 'pokeapi_indisponivel', 'A PokeAPI respondeu com erro.');
    return r.json();
  }

  async function garantirCatalogo() {
    const { rows: [s] } = await pool.query('SELECT count(*) AS n, max(atualizado_em) AS ultima FROM catalogo_especies');
    if (s.n > 0 && agora().getTime() - new Date(s.ultima).getTime() < CATALOGO_TTL) return;
    try {
      const dados = await pegarJson('/pokemon-species?limit=2000');
      const ids = [];
      const nomes = [];
      for (const it of dados.results ?? []) {
        const m = /\/pokemon-species\/(\d+)\/?$/.exec(it.url ?? '');
        if (m && typeof it.name === 'string') { ids.push(Number(m[1])); nomes.push(nomeOriginal(Number(m[1]))); }
      }
      if (!ids.length) throw erro(502, 'pokeapi_indisponivel', 'Resposta inesperada da PokeAPI.');
      await pool.query(
        `INSERT INTO catalogo_especies (id, nome) SELECT * FROM unnest($1::int[], $2::text[])
         ON CONFLICT (id) DO UPDATE SET nome = EXCLUDED.nome, atualizado_em = now()`,
        [ids, nomes],
      );
    } catch (e) {
      if (s.n > 0) return; // usa o catálogo antigo se a API falhar
      throw e;
    }
  }

  async function buscar(termo) {
    const q = String(termo ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (q.length < 2) return [];
    await garantirCatalogo();
    const { rows } = await pool.query(
      `SELECT id, nome FROM catalogo_especies
       WHERE lower(nome) LIKE '%' || $1 || '%'
       ORDER BY (lower(nome) LIKE $1 || '%') DESC, nome LIMIT 10`,
      [q],
    );
    return rows;
  }

  async function obter(id) {
    if (!Number.isInteger(id) || id < 1 || id > 100000) throw erro(400, 'especie_invalida', 'Número de espécie inválido.');
    const { rows: [c] } = await pool.query('SELECT * FROM especies_cache WHERE id = $1', [id]);
    if (c && agora().getTime() - new Date(c.atualizado_em).getTime() < ESPECIE_TTL) return c;
    try {
      const d = await pegarJson(`/pokemon-species/${id}`);
      const habitat = d.habitat?.name ?? null;
      const cor = d.color?.name ?? 'white';
      const tipo = derivarTipo({ habitat, cor });
      const { rows: [novo] } = await pool.query(
        `INSERT INTO especies_cache (id, nome, habitat, cor, tipo, raridade, taxa_captura) VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (id) DO UPDATE SET nome=$2, habitat=$3, cor=$4, tipo=$5, raridade=$6, taxa_captura=$7, atualizado_em=now()
         RETURNING *`,
        [id, nomeOriginal(id), habitat, cor, tipo, classificar({ id, is_mythical: d.is_mythical, is_legendary: d.is_legendary, capture_rate: d.capture_rate }), Number.isInteger(d.capture_rate) ? d.capture_rate : null],
      );
      return novo;
    } catch (e) {
      if (c) return c; // cache antigo é melhor que nada
      throw e;
    }
  }

  /** Números de todas as espécies do catálogo (usado no sorteio e no Lumidex). */
  async function ids() {
    await garantirCatalogo();
    const { rows } = await pool.query('SELECT id FROM catalogo_especies ORDER BY id');
    return rows.map((r) => r.id);
  }

  return { buscar, obter, garantirCatalogo, ids };
}
