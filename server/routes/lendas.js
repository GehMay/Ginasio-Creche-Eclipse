import { montarLendas } from '../rules/lendas.js';
import { ESPECIAIS } from '../rules/captura.js';

export function registrar(r, ctx) {
  const { pool } = ctx;

  r.get('/api/lendas', async (c) => {
    const { rows: [p] } = await pool.query(
      `SELECT
         (SELECT count(*) FROM lumidex WHERE usuario_id = $1 AND capturas > 0) AS capturados,
         COALESCE((SELECT array_agg(DISTINCT e.tipo) FROM lumidex l JOIN especies_cache e ON e.id = l.especie_id WHERE l.usuario_id = $1 AND l.capturas > 0), '{}') AS tipos,
         EXISTS (SELECT 1 FROM insignias WHERE usuario_id = $1) AS insignia,
         (SELECT count(*) FROM reservas WHERE usuario_id = $1 AND status = 'finalizada') AS estadias,
         EXISTS (SELECT 1 FROM lumidex l JOIN especies_cache e ON e.id = l.especie_id WHERE l.usuario_id = $1 AND l.capturas > 0 AND e.raridade = ANY($2)) AS especial`,
      [c.user.id, ESPECIAIS]);
    return montarLendas(p);
  });
}
