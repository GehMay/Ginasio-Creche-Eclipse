import { erro, inteiro } from '../http.js';
import { transacao } from '../db.js';
import { gerarHorarios, validarAgendamento, diaLocal, ANTECEDENCIA_MINIMA_MIN } from '../rules/desafios.js';
import { vantagem, TIPOS_DA_LIDER } from '../rules/tipos.js';

const ehEquipe = (u) => u.papel === 'equipe' || u.papel === 'lider';

const SELECT_DESAFIO = `
  SELECT d.id, d.usuario_id, u.nome AS treinador, d.criatura_id, d.status, d.criado_em, d.resolvido_em,
         h.id AS horario_id, h.inicio, e.nome AS especie, e.tipo, c.apelido
  FROM desafios d JOIN usuarios u ON u.id = d.usuario_id JOIN horarios_lider h ON h.id = d.horario_id
  JOIN criaturas c ON c.id = d.criatura_id JOIN especies_cache e ON e.id = c.especie_id`;

function comDica(d) {
  // Dica narrativa: o melhor confronto entre o tipo da criatura e os tipos da Líder.
  const rel = TIPOS_DA_LIDER.map((t) => vantagem(d.tipo, t));
  return { ...d, dica: rel.includes('vantagem') ? 'vantagem' : rel.includes('desvantagem') ? 'desvantagem' : 'neutra' };
}

export function registrar(r, ctx) {
  const { pool } = ctx;

  r.get('/api/desafios/horarios', async (c) => {
    const { rows } = await pool.query(
      `SELECT h.id, h.inicio FROM horarios_lider h
       WHERE h.inicio > $1::timestamptz + make_interval(mins => $2)
         AND h.inicio < $1::timestamptz + interval '21 days'
         AND NOT EXISTS (SELECT 1 FROM desafios d WHERE d.horario_id = h.id AND d.status <> 'cancelado')
       ORDER BY h.inicio`, [c.agora.toISOString(), ANTECEDENCIA_MINIMA_MIN]);
    return { horarios: rows };
  });

  r.post('/api/desafios', async (c) => {
    const criaturaId = inteiro(c.body.criatura_id, 'criatura_id');
    const horarioId = inteiro(c.body.horario_id, 'horario_id');
    const id = await transacao(pool, async (db) => {
      await db.query("SELECT pg_advisory_xact_lock(hashtext('creche'))"); // mesma trava da creche: as regras se cruzam
      const { rows: [cr] } = await db.query('SELECT id FROM criaturas WHERE id = $1 AND usuario_id = $2', [criaturaId, c.user.id]);
      if (!cr) throw erro(404, 'criatura_nao_encontrada', 'Criatura não encontrada no seu time.');
      const { rows: [h] } = await db.query('SELECT id, inicio FROM horarios_lider WHERE id = $1', [horarioId]);
      if (!h) throw erro(404, 'horario_nao_encontrado', 'Horário não encontrado.');
      const inicio = new Date(h.inicio).toISOString();
      const dia = diaLocal(inicio);
      const { rows: hosp } = await db.query(
        `SELECT 1 FROM reservas WHERE criatura_id = $1 AND status IN ('aprovada','em_estadia') AND entrada <= $2::date AND saida > $2::date`, [criaturaId, dia]);
      const { rows: ja } = await db.query("SELECT 1 FROM desafios WHERE usuario_id = $1 AND status = 'agendado'", [c.user.id]);
      const falha = validarAgendamento({ inicio, agora: c.agora, criaturaHospedada: hosp.length > 0, jaTemDesafio: ja.length > 0 });
      if (falha) {
        const msgs = { horario_muito_proximo: `Agende com pelo menos ${ANTECEDENCIA_MINIMA_MIN} minutos de antecedência.`,
          criatura_hospedada_nao_luta: 'Criatura hospedada na creche não pode lutar.', ja_tem_desafio_agendado: 'Você já tem um desafio agendado.' };
        throw erro(409, falha, msgs[falha]);
      }
      try {
        const { rows: [novo] } = await db.query('INSERT INTO desafios (usuario_id, criatura_id, horario_id) VALUES ($1,$2,$3) RETURNING id', [c.user.id, criaturaId, horarioId]);
        return novo.id;
      } catch (e) {
        if (e.code === '23505') throw erro(409, 'horario_ocupado', 'Esse horário acabou de ser ocupado.');
        throw e;
      }
    });
    const { rows: [d] } = await pool.query(`${SELECT_DESAFIO} WHERE d.id = $1`, [id]);
    return [201, { desafio: comDica(d) }];
  });

  r.get('/api/desafios', async (c) => {
    const todos = c.query.get('todos') === '1';
    if (todos && !ehEquipe(c.user)) throw erro(403, 'sem_permissao', 'Apenas a equipe vê todos os desafios.');
    const { rows } = await pool.query(`${SELECT_DESAFIO} ${todos ? '' : 'WHERE d.usuario_id = $1'} ORDER BY h.inicio DESC LIMIT 200`, todos ? [] : [c.user.id]);
    return { desafios: rows.map(comDica) };
  });

  r.post('/api/desafios/:id/cancelar', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const { rows: [d] } = await pool.query(`${SELECT_DESAFIO} WHERE d.id = $1`, [id]);
    if (!d || (d.usuario_id !== c.user.id && !ehEquipe(c.user))) throw erro(404, 'desafio_nao_encontrado', 'Desafio não encontrado.');
    if (d.status !== 'agendado') throw erro(409, 'transicao_invalida', 'Só desafios agendados podem ser cancelados.');
    await pool.query("UPDATE desafios SET status = 'cancelado' WHERE id = $1", [id]);
    return { desafio: { ...d, status: 'cancelado' } };
  });

  r.post('/api/desafios/:id/resultado', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const resultado = c.body.resultado;
    if (!['vitoria', 'derrota'].includes(resultado)) throw erro(400, 'resultado_invalido', 'Use "vitoria" ou "derrota".');
    const insigniaNova = await transacao(pool, async (db) => {
      const { rows: [d] } = await db.query(
        `SELECT d.id, d.usuario_id, d.status, h.inicio FROM desafios d JOIN horarios_lider h ON h.id = d.horario_id WHERE d.id = $1 FOR UPDATE OF d`, [id]);
      if (!d) throw erro(404, 'desafio_nao_encontrado', 'Desafio não encontrado.');
      if (d.status !== 'agendado') throw erro(409, 'transicao_invalida', 'Esse desafio já foi concluído ou cancelado.');
      if (new Date(d.inicio) > c.agora) throw erro(409, 'desafio_no_futuro', 'O resultado só pode ser registrado a partir do horário marcado.');
      await db.query('UPDATE desafios SET status = $2, resolvido_em = $3 WHERE id = $1', [id, resultado, c.agora]);
      if (resultado !== 'vitoria') return false;
      const { rowCount } = await db.query('INSERT INTO insignias (usuario_id, desafio_id, conquistada_em) VALUES ($1,$2,$3) ON CONFLICT (usuario_id) DO NOTHING', [d.usuario_id, id, c.agora]);
      return rowCount > 0;
    });
    const { rows: [d] } = await pool.query(`${SELECT_DESAFIO} WHERE d.id = $1`, [id]);
    return { desafio: comDica(d), insignia_nova: insigniaNova };
  }, { papeis: ['lider'] });

  // --- Agenda da Líder ---
  r.post('/api/lider/horarios/gerar', async (c) => {
    const dias = Math.min(60, Math.max(1, Number(c.body.dias ?? 14) | 0));
    const instantes = gerarHorarios(c.hoje, dias);
    const { rowCount } = await pool.query(
      'INSERT INTO horarios_lider (inicio) SELECT unnest($1::timestamptz[]) ON CONFLICT (inicio) DO NOTHING', [instantes]);
    return { criados: rowCount };
  }, { papeis: ['lider'] });

  r.delete('/api/lider/horarios/:id', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const { rows } = await pool.query("SELECT 1 FROM desafios WHERE horario_id = $1 AND status <> 'cancelado'", [id]);
    if (rows.length) throw erro(409, 'horario_em_uso', 'Há um desafio nesse horário.');
    await pool.query('DELETE FROM horarios_lider WHERE id = $1', [id]);
    return { ok: true };
  }, { papeis: ['lider'] });

  r.post('/api/lider/equipe', async (c) => {
    const email = String(c.body.email ?? '').trim().toLowerCase();
    const { rows: [u] } = await pool.query("UPDATE usuarios SET papel = 'equipe' WHERE lower(email) = $1 AND papel = 'treinador' RETURNING id, nome, email, papel", [email]);
    if (!u) throw erro(404, 'usuario_nao_encontrado', 'Nenhum treinador com esse e-mail.');
    return { usuario: u };
  }, { papeis: ['lider'] });
}
