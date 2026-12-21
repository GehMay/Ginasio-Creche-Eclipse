import { erro, inteiro } from '../http.js';
import { TIPOS, CICLO, vantagem, TIPOS_DA_LIDER } from '../rules/tipos.js';

export const LIMITE_TIME = 6;

const SELECT_CRIATURA = `
  SELECT c.id, c.especie_id, c.apelido, c.nivel, e.nome, e.tipo, e.habitat, e.cor,
         EXISTS (SELECT 1 FROM reservas r WHERE r.criatura_id = c.id AND r.status = 'em_estadia') AS hospedada
  FROM criaturas c JOIN especies_cache e ON e.id = c.especie_id`;

export function registrar(r, ctx) {
  const { pool, especies } = ctx;

  r.get('/api/tipos', async () => ({
    tipos: CICLO.map((id) => ({
      id, ...TIPOS[id],
      forte_contra: CICLO.filter((o) => vantagem(id, o) === 'vantagem'),
      fraco_contra: CICLO.filter((o) => vantagem(id, o) === 'desvantagem'),
    })),
    tipos_da_lider: TIPOS_DA_LIDER,
  }), { auth: false });

  r.get('/api/especies/busca', async (c) => ({ resultados: await especies.buscar(c.query.get('q')) }));

  r.get('/api/especies/:id', async (c) => ({ especie: await especies.obter(Number(c.params.id)) }));

  r.get('/api/time', async (c) => {
    const { rows } = await pool.query(`${SELECT_CRIATURA} WHERE c.usuario_id = $1 ORDER BY c.id`, [c.user.id]);
    return { criaturas: rows, limite: LIMITE_TIME };
  });

  r.post('/api/time', async (c) => {
    const especieId = inteiro(c.body.especie_id, 'especie_id');
    const apelido = c.body.apelido == null || c.body.apelido === '' ? null : String(c.body.apelido).trim();
    if (apelido && apelido.length > 30) throw erro(400, 'apelido_invalido', 'O apelido pode ter até 30 caracteres.');
    const { rows: [{ n }] } = await pool.query('SELECT count(*) AS n FROM criaturas WHERE usuario_id = $1', [c.user.id]);
    if (n >= LIMITE_TIME) throw erro(409, 'time_cheio', `O time comporta até ${LIMITE_TIME} criaturas.`);
    await especies.obter(especieId); // garante a espécie no cache
    const { rows: [nova] } = await pool.query(
      'INSERT INTO criaturas (usuario_id, especie_id, apelido) VALUES ($1,$2,$3) RETURNING id', [c.user.id, especieId, apelido]);
    const { rows: [cr] } = await pool.query(`${SELECT_CRIATURA} WHERE c.id = $1`, [nova.id]);
    return [201, { criatura: cr }];
  });

  r.patch('/api/time/:id', async (c) => {
    const apelido = c.body.apelido == null || c.body.apelido === '' ? null : String(c.body.apelido).trim();
    if (apelido && apelido.length > 30) throw erro(400, 'apelido_invalido', 'O apelido pode ter até 30 caracteres.');
    const { rowCount } = await pool.query('UPDATE criaturas SET apelido = $3 WHERE id = $1 AND usuario_id = $2', [inteiro(c.params.id, 'id'), c.user.id, apelido]);
    if (!rowCount) throw erro(404, 'criatura_nao_encontrada', 'Criatura não encontrada.');
    const { rows: [cr] } = await pool.query(`${SELECT_CRIATURA} WHERE c.id = $1`, [Number(c.params.id)]);
    return { criatura: cr };
  });

  r.delete('/api/time/:id', async (c) => {
    const id = inteiro(c.params.id, 'id');
    const { rows: [dono] } = await pool.query('SELECT 1 FROM criaturas WHERE id = $1 AND usuario_id = $2', [id, c.user.id]);
    if (!dono) throw erro(404, 'criatura_nao_encontrada', 'Criatura não encontrada.');
    const { rows: [uso] } = await pool.query(
      `SELECT (SELECT count(*) FROM reservas WHERE criatura_id = $1 AND status IN ('pendente','aprovada','em_estadia')) AS reservas,
              (SELECT count(*) FROM desafios WHERE criatura_id = $1 AND status = 'agendado') AS desafios`, [id]);
    if (uso.reservas > 0 || uso.desafios > 0) throw erro(409, 'criatura_em_uso', 'Cancele as reservas e desafios dessa criatura antes de removê-la.');
    await pool.query('DELETE FROM criaturas WHERE id = $1', [id]);
    return { ok: true };
  });
}
