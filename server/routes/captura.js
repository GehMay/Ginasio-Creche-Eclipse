import { erro, inteiro } from '../http.js';
import { transacao } from '../db.js';
import { RARIDADES, ENERGIA_MAX, ENERGIA_REGEN_MS, TENTATIVAS, energiaAtual, chanceCaptura } from '../rules/captura.js';

const PUBLICA = (e) => ({ id: e.id, nome: e.nome, tipo: e.tipo, raridade: e.raridade });

export function registrar(r, ctx) {
  const { pool, especies, aleatorio } = ctx;

  /** Energia do jogador (cria a linha cheia no primeiro acesso). Bloqueia a linha se estiver numa transação. */
  async function lerEnergia(db, usuarioId, agora, travar = false) {
    await db.query('INSERT INTO captura_jogador (usuario_id, energia, atualizada_em) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [usuarioId, ENERGIA_MAX, agora]);
    const { rows: [l] } = await db.query(`SELECT energia, atualizada_em FROM captura_jogador WHERE usuario_id = $1${travar ? ' FOR UPDATE' : ''}`, [usuarioId]);
    return energiaAtual(l, agora);
  }

  async function encontroAberto(db, usuarioId) {
    const { rows: [e] } = await db.query(
      `SELECT en.id, en.tentativas, c.id AS especie_id, c.nome, c.tipo, c.raridade
       FROM encontros en JOIN especies_cache c ON c.id = en.especie_id WHERE en.usuario_id = $1 AND en.status = 'aberto'`, [usuarioId]);
    return e ? { id: e.id, tentativas: e.tentativas, especie: PUBLICA({ id: e.especie_id, ...e }) } : null;
  }

  /** Sorteia uma espécie selvagem: míticos, lendários e divinos nunca aparecem; raros aparecem pouco. */
  async function sortearSelvagem() {
    const todos = await especies.ids();
    if (!todos.length) throw erro(503, 'sem_especies', 'Nenhuma espécie disponível agora.');
    for (let i = 0; i < 25; i++) {
      const esp = await especies.obter(todos[Math.floor(aleatorio() * todos.length)]);
      if (!RARIDADES[esp.raridade].selvagem) continue;
      if (esp.raridade === 'raro' && aleatorio() > 0.3) continue;
      return esp;
    }
    throw erro(503, 'sem_especies', 'Não foi possível encontrar um lumi agora. Tente de novo.');
  }

  r.get('/api/captura', async (c) => {
    const e = await lerEnergia(pool, c.user.id, c.agora);
    return { ...e, max: ENERGIA_MAX, regen_segundos: ENERGIA_REGEN_MS / 1000, tentativas: TENTATIVAS, encontro: await encontroAberto(pool, c.user.id) };
  });

  r.post('/api/captura/encontro', async (c) => {
    const ja = await encontroAberto(pool, c.user.id);
    if (ja) return { encontro: ja };
    const esp = await sortearSelvagem();
    return transacao(pool, async (db) => {
      const e = await lerEnergia(db, c.user.id, c.agora, true);
      const aberto = await encontroAberto(db, c.user.id);
      if (aberto) return { encontro: aberto };
      if (e.energia < 1) throw erro(409, 'sem_energia', 'Sua energia lunar acabou. Ela volta aos poucos.');
      const nova = e.energia - 1;
      await db.query('UPDATE captura_jogador SET energia = $2, atualizada_em = $3 WHERE usuario_id = $1', [c.user.id, nova, c.agora]);
      await db.query('INSERT INTO encontros (usuario_id, especie_id, tentativas) VALUES ($1,$2,$3)', [c.user.id, esp.id, TENTATIVAS]);
      await db.query('INSERT INTO lumidex (usuario_id, especie_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [c.user.id, esp.id]);
      return { encontro: await encontroAberto(db, c.user.id), energia: nova };
    });
  });

  r.post('/api/captura/encontro/:id/orbe', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const precisao = Number(c.body.precisao);
    if (!Number.isFinite(precisao) || precisao < 0 || precisao > 1) throw erro(400, 'precisao_invalida', 'Precisão inválida.');
    return transacao(pool, async (db) => {
      const { rows: [en] } = await db.query(
        `SELECT en.*, c.nome, c.tipo, c.raridade FROM encontros en JOIN especies_cache c ON c.id = en.especie_id
         WHERE en.id = $1 AND en.usuario_id = $2 FOR UPDATE OF en`, [id, c.user.id]);
      if (!en) throw erro(404, 'encontro_nao_encontrado', 'Encontro não encontrado.');
      if (en.status !== 'aberto') throw erro(409, 'encontro_encerrado', 'Esse encontro já terminou.');
      const chance = chanceCaptura(en.raridade, precisao);
      const sorte = aleatorio();
      if (sorte < chance) {
        await db.query("UPDATE encontros SET status = 'capturado', tentativas = tentativas - 1 WHERE id = $1", [id]);
        await db.query(
          `INSERT INTO lumidex (usuario_id, especie_id, capturas, primeira_captura_em) VALUES ($1,$2,1,$3)
           ON CONFLICT (usuario_id, especie_id) DO UPDATE SET capturas = lumidex.capturas + 1,
             primeira_captura_em = COALESCE(lumidex.primeira_captura_em, $3)`, [c.user.id, en.especie_id, c.agora]);
        return { resultado: 'capturado', especie: PUBLICA({ id: en.especie_id, ...en }) };
      }
      const restantes = en.tentativas - 1;
      if (restantes <= 0) {
        await db.query("UPDATE encontros SET status = 'fugiu', tentativas = 0 WHERE id = $1", [id]);
        return { resultado: 'fugiu', especie: PUBLICA({ id: en.especie_id, ...en }) };
      }
      await db.query('UPDATE encontros SET tentativas = $2 WHERE id = $1', [id, restantes]);
      return { resultado: 'escapou', tentativas: restantes, quase: sorte < chance + 0.2 };
    });
  });

  r.post('/api/captura/encontro/:id/fugir', async (c) => {
    const { rowCount } = await pool.query("UPDATE encontros SET status = 'fugiu' WHERE id = $1 AND usuario_id = $2 AND status = 'aberto'", [inteiro(c.params.id, 'id'), c.user.id]);
    if (!rowCount) throw erro(404, 'encontro_nao_encontrado', 'Nenhum encontro aberto com esse número.');
    return { ok: true };
  });

  // --- Lumidex: toda espécie do catálogo, mas só revela o que o treinador já viu ---
  r.get('/api/lumidex', async (c) => {
    const todos = await especies.ids();
    const { rows } = await pool.query(
      `SELECT l.especie_id, l.capturas, e.nome, e.tipo, e.raridade
       FROM lumidex l LEFT JOIN especies_cache e ON e.id = l.especie_id WHERE l.usuario_id = $1`, [c.user.id]);
    const porId = new Map(rows.map((x) => [x.especie_id, x]));
    const itens = todos.map((id) => {
      const x = porId.get(id);
      if (!x) return { id, estado: 'nao_visto' };
      return { id, estado: x.capturas > 0 ? 'capturado' : 'visto', nome: x.nome, tipo: x.tipo, raridade: x.raridade, capturas: x.capturas };
    });
    return { total: todos.length, vistos: rows.length, capturados: rows.filter((x) => x.capturas > 0).length, itens };
  });

  // --- Concessões da Líder: o único caminho para míticos, lendários e divinos ---
  r.get('/api/lider/treinadores', async () => {
    const { rows } = await pool.query("SELECT id, nome, email FROM usuarios WHERE papel = 'treinador' ORDER BY nome LIMIT 200");
    return { treinadores: rows };
  }, { papeis: ['lider'] });

  r.post('/api/lider/conceder', async (c) => {
    const usuarioId = inteiro(c.body.usuario_id, 'usuario_id');
    const especieId = inteiro(c.body.especie_id, 'especie_id');
    const motivo = String(c.body.motivo ?? '').trim();
    if (motivo.length < 3 || motivo.length > 200) throw erro(400, 'motivo_invalido', 'Explique o motivo da concessão (3 a 200 caracteres).');
    const { rows: [u] } = await pool.query("SELECT id, nome FROM usuarios WHERE id = $1 AND papel = 'treinador'", [usuarioId]);
    if (!u) throw erro(404, 'usuario_nao_encontrado', 'Treinador não encontrado.');
    const esp = await especies.obter(especieId);
    await transacao(pool, async (db) => {
      await db.query(
        `INSERT INTO lumidex (usuario_id, especie_id, capturas, primeira_captura_em, origem) VALUES ($1,$2,1,$3,'concessao')
         ON CONFLICT (usuario_id, especie_id) DO UPDATE SET capturas = lumidex.capturas + 1, primeira_captura_em = COALESCE(lumidex.primeira_captura_em, $3)`,
        [usuarioId, especieId, c.agora]);
      await db.query('INSERT INTO concessoes (usuario_id, especie_id, lider_id, motivo) VALUES ($1,$2,$3,$4)', [usuarioId, especieId, c.user.id, motivo]);
    });
    return [201, { concedido: { treinador: u.nome, especie: PUBLICA(esp) } }];
  }, { papeis: ['lider'] });

  r.get('/api/lider/concessoes', async () => {
    const { rows } = await pool.query(
      `SELECT k.id, k.criado_em, k.motivo, u.nome AS treinador, e.nome AS especie, e.raridade, k.especie_id
       FROM concessoes k JOIN usuarios u ON u.id = k.usuario_id LEFT JOIN especies_cache e ON e.id = k.especie_id ORDER BY k.id DESC LIMIT 50`);
    return { concessoes: rows };
  }, { papeis: ['lider'] });
}
