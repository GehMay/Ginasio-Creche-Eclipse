import { ocupacaoPorDia } from './creche.js';

export function registrar(r, ctx) {
  const { pool, config } = ctx;

  // Ranking público: consulta agregada com função de janela (RANK).
  r.get('/api/ranking', async () => {
    const { rows } = await pool.query(
      `SELECT u.id, u.nome,
              count(d.id) FILTER (WHERE d.status = 'vitoria') AS vitorias,
              count(d.id) FILTER (WHERE d.status IN ('vitoria','derrota')) AS desafios,
              (i.id IS NOT NULL) AS insignia,
              (SELECT count(*) FROM reservas r WHERE r.usuario_id = u.id AND r.status = 'finalizada') AS estadias,
              RANK() OVER (ORDER BY count(d.id) FILTER (WHERE d.status = 'vitoria') DESC,
                                    count(d.id) FILTER (WHERE d.status IN ('vitoria','derrota')) ASC) AS posicao
       FROM usuarios u
       LEFT JOIN desafios d ON d.usuario_id = u.id
       LEFT JOIN insignias i ON i.usuario_id = u.id
       WHERE u.papel = 'treinador'
       GROUP BY u.id, u.nome, i.id
       HAVING count(d.id) FILTER (WHERE d.status IN ('vitoria','derrota')) > 0
       ORDER BY posicao, u.nome LIMIT 20`);
    return { ranking: rows };
  }, { auth: false });

  r.get('/api/painel/resumo', async (c) => {
    const [ocup] = await ocupacaoPorDia(pool, c.hoje, new Date(Date.parse(c.hoje + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10));
    const { rows: [s] } = await pool.query(
      `SELECT
        (SELECT count(*) FROM reservas WHERE status = 'pendente') AS reservas_pendentes,
        (SELECT count(*) FROM reservas WHERE status = 'em_estadia') AS em_estadia,
        (SELECT count(*) FROM reservas WHERE status = 'aprovada') AS aprovadas,
        (SELECT COALESCE(sum(valor_total),0) FROM reservas WHERE status = 'finalizada') AS receita_luas,
        (SELECT count(*) FROM desafios WHERE status = 'agendado') AS desafios_agendados,
        (SELECT count(*) FROM desafios d JOIN horarios_lider h ON h.id = d.horario_id
           WHERE d.status = 'agendado' AND (h.inicio AT TIME ZONE 'America/Sao_Paulo')::date = $1::date) AS desafios_hoje,
        (SELECT count(*) FROM desafios WHERE status = 'vitoria') AS vitorias,
        (SELECT count(*) FROM desafios WHERE status = 'derrota') AS derrotas,
        (SELECT count(*) FROM insignias) AS insignias,
        (SELECT count(*) FROM usuarios WHERE papel = 'treinador') AS treinadores`, [c.hoje]);
    return { resumo: { ...s, vagas_por_dia: config.vagasPorDia, ocupadas_hoje: ocup?.ocupadas ?? 0 } };
  }, { papeis: ['equipe', 'lider'] });
}
