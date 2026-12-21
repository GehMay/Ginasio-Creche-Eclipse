import { erro, inteiro } from '../http.js';
import { transacao } from '../db.js';
import {
  DIARIA_LUAS, DESCONTO_INSIGNIA_PCT, DESCONTO_SEMANA_PCT, DESCONTO_MAXIMO_PCT, MAX_NOITES,
  validarPeriodo, calcularValor, podeTransicionar, ACAO_PARA_STATUS, podeFazerCheckin, niveisGanhos, ehDataIso,
} from '../rules/creche.js';

const SELECT_RESERVA = `
  SELECT r.id, r.usuario_id, u.nome AS treinador, r.criatura_id, r.entrada, r.saida, r.status,
         r.valor_bruto, r.desconto_pct, r.valor_total, r.niveis_ganhos, r.checkin_em, r.checkout_em, r.criado_em,
         e.nome AS especie, e.tipo, c.apelido, c.especie_id
  FROM reservas r JOIN usuarios u ON u.id = r.usuario_id
  JOIN criaturas c ON c.id = r.criatura_id JOIN especies_cache e ON e.id = c.especie_id`;

const ehEquipe = (u) => u.papel === 'equipe' || u.papel === 'lider';

async function temInsignia(db, usuarioId) {
  const { rows } = await db.query('SELECT 1 FROM insignias WHERE usuario_id = $1', [usuarioId]);
  return rows.length > 0;
}

/** Ocupação por dia no período [de, ate) — usada pelo calendário e pela checagem de vagas. */
export async function ocupacaoPorDia(db, de, ate) {
  const { rows } = await db.query(
    `SELECT to_char(d, 'YYYY-MM-DD') AS dia, count(r.id) AS ocupadas
     FROM generate_series($1::date, $2::date - 1, interval '1 day') d
     LEFT JOIN reservas r ON r.status IN ('pendente','aprovada','em_estadia') AND r.entrada <= d AND r.saida > d
     GROUP BY d ORDER BY d`, [de, ate]);
  return rows;
}

function mensagemTransicao(acao) {
  return { aprovar: 'Só reservas pendentes podem ser aprovadas.', recusar: 'Só reservas pendentes podem ser recusadas.',
    checkin: 'O check-in só vale para reservas aprovadas.', checkout: 'Só faz check-out quem fez check-in.',
    cancelar: 'Essa reserva não pode mais ser cancelada.' }[acao];
}

export function registrar(r, ctx) {
  const { pool, config } = ctx;

  r.get('/api/creche/info', async () => ({
    diaria: DIARIA_LUAS, vagas_por_dia: config.vagasPorDia, max_noites: MAX_NOITES,
    desconto_insignia_pct: DESCONTO_INSIGNIA_PCT, desconto_semana_pct: DESCONTO_SEMANA_PCT, desconto_maximo_pct: DESCONTO_MAXIMO_PCT,
  }), { auth: false });

  r.get('/api/creche/calendario', async (c) => {
    const mes = c.query.get('mes') ?? c.hoje.slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw erro(400, 'mes_invalido', 'Use o formato AAAA-MM.');
    const de = `${mes}-01`;
    const prox = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 1)).toISOString().slice(0, 10);
    const dias = (await ocupacaoPorDia(pool, de, prox)).map((d) => ({ dia: d.dia, ocupadas: d.ocupadas, livres: Math.max(0, config.vagasPorDia - d.ocupadas) }));
    return { mes, vagas: config.vagasPorDia, dias };
  });

  r.post('/api/creche/orcamento', async (c) => {
    const { entrada, saida } = c.body;
    const erroPeriodo = validarPeriodo(entrada, saida, c.hoje);
    if (erroPeriodo) throw erro(400, erroPeriodo, 'Período inválido.');
    return { orcamento: calcularValor({ entrada, saida, temInsignia: await temInsignia(pool, c.user.id) }) };
  });

  r.post('/api/reservas', async (c) => {
    const criaturaId = inteiro(c.body.criatura_id, 'criatura_id');
    const { entrada, saida } = c.body;
    const erroPeriodo = validarPeriodo(entrada, saida, c.hoje);
    if (erroPeriodo) throw erro(400, erroPeriodo, 'Período inválido: confira as datas.');

    const id = await transacao(pool, async (db) => {
      // Serializa as reservas: sem isso, dois pedidos simultâneos poderiam ocupar a última vaga ao mesmo tempo.
      await db.query("SELECT pg_advisory_xact_lock(hashtext('creche'))");
      const { rows: [cr] } = await db.query('SELECT id FROM criaturas WHERE id = $1 AND usuario_id = $2', [criaturaId, c.user.id]);
      if (!cr) throw erro(404, 'criatura_nao_encontrada', 'Criatura não encontrada no seu time.');

      // Regra que liga os módulos: quem tem desafio marcado no período não pode ser hospedado.
      const { rows: conflito } = await db.query(
        `SELECT 1 FROM desafios d JOIN horarios_lider h ON h.id = d.horario_id
         WHERE d.criatura_id = $1 AND d.status = 'agendado'
           AND (h.inicio AT TIME ZONE 'America/Sao_Paulo')::date >= $2::date
           AND (h.inicio AT TIME ZONE 'America/Sao_Paulo')::date < $3::date`, [criaturaId, entrada, saida]);
      if (conflito.length) throw erro(409, 'criatura_com_desafio_no_periodo', 'Essa criatura tem um desafio marcado nesse período.');

      const ocupacao = await ocupacaoPorDia(db, entrada, saida);
      const lotado = ocupacao.find((d) => d.ocupadas >= config.vagasPorDia);
      if (lotado) throw erro(409, 'sem_vagas', `Sem vagas em ${lotado.dia}.`);

      const v = calcularValor({ entrada, saida, temInsignia: await temInsignia(db, c.user.id) });
      try {
        const { rows: [nova] } = await db.query(
          `INSERT INTO reservas (usuario_id, criatura_id, entrada, saida, valor_bruto, desconto_pct, valor_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [c.user.id, criaturaId, entrada, saida, v.bruto, v.descontoPct, v.total]);
        return nova.id;
      } catch (e) {
        if (e.code === '23P01') throw erro(409, 'criatura_ja_reservada', 'Essa criatura já tem uma reserva nesse período.');
        throw e;
      }
    });
    const { rows: [reserva] } = await pool.query(`${SELECT_RESERVA} WHERE r.id = $1`, [id]);
    return [201, { reserva }];
  });

  r.get('/api/reservas', async (c) => {
    const status = c.query.get('status');
    const todas = c.query.get('todas') === '1';
    if (todas && !ehEquipe(c.user)) throw erro(403, 'sem_permissao', 'Apenas a equipe vê todas as reservas.');
    const filtros = [];
    const params = [];
    if (!todas) { params.push(c.user.id); filtros.push(`r.usuario_id = $${params.length}`); }
    if (status) { params.push(status); filtros.push(`r.status = $${params.length}`); }
    const { rows } = await pool.query(`${SELECT_RESERVA} ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''} ORDER BY r.entrada DESC, r.id DESC LIMIT 200`, params);
    return { reservas: rows };
  });

  r.get('/api/reservas/:id', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const { rows: [reserva] } = await pool.query(`${SELECT_RESERVA} WHERE r.id = $1`, [id]);
    if (!reserva || (reserva.usuario_id !== c.user.id && !ehEquipe(c.user))) throw erro(404, 'reserva_nao_encontrada', 'Reserva não encontrada.');
    const { rows: diario } = await pool.query(
      `SELECT d.id, d.texto, d.criado_em, COALESCE(u.nome, 'Equipe') AS autor
       FROM diario d LEFT JOIN usuarios u ON u.id = d.autor_id WHERE d.reserva_id = $1 ORDER BY d.criado_em, d.id`, [id]);
    return { reserva, diario };
  });

  r.post('/api/reservas/:id/diario', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const texto = String(c.body.texto ?? '').trim();
    if (texto.length < 1 || texto.length > 500) throw erro(400, 'texto_invalido', 'Escreva de 1 a 500 caracteres.');
    const { rows: [res] } = await pool.query('SELECT status FROM reservas WHERE id = $1', [id]);
    if (!res) throw erro(404, 'reserva_nao_encontrada', 'Reserva não encontrada.');
    if (res.status !== 'em_estadia') throw erro(409, 'estadia_nao_ativa', 'O diário só recebe anotações durante a estadia.');
    const { rows: [e] } = await pool.query('INSERT INTO diario (reserva_id, autor_id, texto) VALUES ($1,$2,$3) RETURNING id, texto, criado_em', [id, c.user.id, texto]);
    return [201, { entrada: e }];
  }, { papeis: ['equipe', 'lider'] });

  // aprovar | recusar | checkin | checkout | cancelar
  r.post('/api/reservas/:id/:acao', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const acao = c.params.acao;
    const destino = ACAO_PARA_STATUS[acao];
    if (!destino) throw erro(404, 'acao_desconhecida', 'Ação desconhecida.');

    await transacao(pool, async (db) => {
      const { rows: [res] } = await db.query('SELECT * FROM reservas WHERE id = $1 FOR UPDATE', [id]);
      const dono = res && res.usuario_id === c.user.id;
      if (!res || (!dono && !ehEquipe(c.user))) throw erro(404, 'reserva_nao_encontrada', 'Reserva não encontrada.');
      if (acao !== 'cancelar' && !ehEquipe(c.user)) throw erro(403, 'sem_permissao', 'Apenas a equipe pode fazer isso.');
      if (!podeTransicionar(res.status, destino)) throw erro(409, 'transicao_invalida', mensagemTransicao(acao));

      if (acao === 'checkin' && !podeFazerCheckin(res.entrada, c.hoje)) throw erro(409, 'checkin_antes_da_entrada', 'O check-in só vale a partir do dia de entrada.');
      if (acao === 'aprovar') {
        const { rows: conflito } = await db.query(
          `SELECT 1 FROM desafios d JOIN horarios_lider h ON h.id = d.horario_id
           WHERE d.criatura_id = $1 AND d.status = 'agendado'
             AND (h.inicio AT TIME ZONE 'America/Sao_Paulo')::date >= $2::date AND (h.inicio AT TIME ZONE 'America/Sao_Paulo')::date < $3::date`,
          [res.criatura_id, res.entrada, res.saida]);
        if (conflito.length) throw erro(409, 'criatura_com_desafio_no_periodo', 'A criatura tem um desafio marcado nesse período.');
      }

      let niveis = 0;
      if (acao === 'checkin') await db.query('UPDATE reservas SET status = $2, checkin_em = $3 WHERE id = $1', [id, destino, c.agora]);
      else if (acao === 'checkout') {
        niveis = niveisGanhos(res.entrada, res.saida, c.hoje);
        await db.query('UPDATE reservas SET status = $2, checkout_em = $3, niveis_ganhos = $4 WHERE id = $1', [id, destino, c.agora, niveis]);
        await db.query('UPDATE criaturas SET nivel = LEAST(100, nivel + $2) WHERE id = $1', [res.criatura_id, niveis]);
      } else await db.query('UPDATE reservas SET status = $2 WHERE id = $1', [id, destino]);

      const nota = { aprovar: 'Reserva aprovada pela equipe.', recusar: 'Reserva recusada.', cancelar: 'Reserva cancelada.',
        checkin: 'Check-in feito. Bem-vinda à Vila Lunária!', checkout: `Check-out feito. A criatura ganhou ${niveis} nível(is).` }[acao];
      await db.query('INSERT INTO diario (reserva_id, autor_id, texto) VALUES ($1,$2,$3)', [id, c.user.id, nota]);
    });
    const { rows: [reserva] } = await pool.query(`${SELECT_RESERVA} WHERE r.id = $1`, [id]);
    return { reserva };
  });

}
