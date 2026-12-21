// Regras puras da captura: raridades, energia e chance. Sem banco, sem rede.

/** Espécies tratadas como "divinas" (escolha de design do projeto; a PokeAPI não tem essa categoria). */
export const DIVINOS = [483, 484, 487, 493, 716, 717, 718];

export const RARIDADES = {
  comum: { nome: 'Comum', chanceBase: 0.85, selvagem: true },
  raro: { nome: 'Raro', chanceBase: 0.5, selvagem: true },
  mitico: { nome: 'Mítico', chanceBase: 0, selvagem: false },
  lendario: { nome: 'Lendário', chanceBase: 0, selvagem: false },
  divino: { nome: 'Divino', chanceBase: 0, selvagem: false },
};
export const ESPECIAIS = ['mitico', 'lendario', 'divino'];

export const ENERGIA_MAX = 8;
export const ENERGIA_REGEN_MS = 5 * 60 * 1000;
export const TENTATIVAS = 3;
const TAXA_RARO = 100; // taxa de captura da PokeAPI abaixo disso (e não lendária/mítica) = raro

/** Classifica a espécie a partir dos campos da PokeAPI (`is_mythical`, `is_legendary`, `capture_rate`). */
export function classificar({ id, is_mythical = false, is_legendary = false, capture_rate = 255 }) {
  if (DIVINOS.includes(id)) return 'divino';
  if (is_mythical) return 'mitico';
  if (is_legendary) return 'lendario';
  return capture_rate < TAXA_RARO ? 'raro' : 'comum';
}

/** Energia lunar com regeneração preguiçosa: 1 ponto a cada 5 min, até o máximo. */
export function energiaAtual({ energia, atualizada_em }, agora) {
  if (energia >= ENERGIA_MAX) return { energia: ENERGIA_MAX, proxima_em: null };
  const passou = Math.max(0, agora.getTime() - new Date(atualizada_em).getTime());
  const ganho = Math.floor(passou / ENERGIA_REGEN_MS);
  const total = Math.min(ENERGIA_MAX, energia + ganho);
  if (total >= ENERGIA_MAX) return { energia: ENERGIA_MAX, proxima_em: null };
  const restante = ENERGIA_REGEN_MS - (passou - ganho * ENERGIA_REGEN_MS);
  return { energia: total, proxima_em: new Date(agora.getTime() + restante).toISOString() };
}

/** Chance de uma orbe capturar: base da raridade escalada pela precisão do lançamento (0 a 1). */
export function chanceCaptura(raridade, precisao) {
  const base = RARIDADES[raridade]?.chanceBase ?? 0;
  const p = Math.min(1, Math.max(0, Number.isFinite(precisao) ? precisao : 0));
  return base * (0.35 + 0.65 * p);
}
