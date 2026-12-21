// Sistema de tipos ORIGINAL do projeto (veja docs/sistema-de-tipos-original.pdf).
// O tipo de uma criatura é calculado a partir do habitat (ou, sem habitat, da cor) vindos da PokeAPI.

// Ordem do ciclo: cada tipo tem vantagem sobre os dois seguintes.
export const CICLO = ['lunar', 'penumbra', 'nevoa', 'cristal', 'raiz', 'mare', 'engrenagem'];

export const TIPOS = {
  lunar:      { nome: 'Lunar',      cor: '#D9DEF5' },
  penumbra:   { nome: 'Penumbra',   cor: '#5B4B8A' },
  nevoa:      { nome: 'Névoa',      cor: '#7FD6D0' },
  cristal:    { nome: 'Cristal',    cor: '#E58AD0' },
  raiz:       { nome: 'Raiz',       cor: '#6CCB7A' },
  mare:       { nome: 'Maré',       cor: '#3F8CFF' },
  engrenagem: { nome: 'Engrenagem', cor: '#E0A458' },
};

const POR_HABITAT = {
  rare: 'lunar',
  cave: 'penumbra',
  grassland: 'nevoa',
  mountain: 'cristal',
  'rough-terrain': 'cristal',
  forest: 'raiz',
  sea: 'mare',
  'waters-edge': 'mare',
  urban: 'engrenagem',
};

const POR_COR = {
  white: 'lunar', yellow: 'lunar',
  black: 'penumbra',
  purple: 'nevoa', pink: 'nevoa',
  gray: 'cristal', brown: 'cristal',
  green: 'raiz',
  blue: 'mare',
  red: 'engrenagem',
};

/** Regra de atribuição: habitat primeiro; se não houver, a cor. */
export function derivarTipo({ habitat, cor }) {
  if (habitat && POR_HABITAT[habitat]) return POR_HABITAT[habitat];
  if (cor && POR_COR[cor]) return POR_COR[cor];
  return 'lunar'; // valor seguro para dados inesperados
}

export function vantagem(atacante, defensor) {
  const i = CICLO.indexOf(atacante);
  const j = CICLO.indexOf(defensor);
  if (i < 0 || j < 0 || i === j) return 'neutra';
  const dist = (j - i + CICLO.length) % CICLO.length;
  if (dist === 1 || dist === 2) return 'vantagem';
  if (dist === CICLO.length - 1 || dist === CICLO.length - 2) return 'desvantagem';
  return 'neutra';
}

export const TIPOS_DA_LIDER = ['lunar', 'penumbra'];
