// Regras de negócio da creche. Funções puras, sem banco de dados: fáceis de testar.

export const DIARIA_LUAS = 40;
export const DESCONTO_INSIGNIA_PCT = 20;
export const DESCONTO_SEMANA_PCT = 10; // estadias de 7 noites ou mais
export const DESCONTO_MAXIMO_PCT = 30;
export const MAX_NOITES = 30;
export const NIVEIS_MAXIMOS_POR_ESTADIA = 10;

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function ehDataIso(s) {
  if (typeof s !== 'string' || !ISO.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Noites entre duas datas ISO (saída exclusiva). */
export function noitesEntre(entrada, saida) {
  return Math.round((Date.parse(saida + 'T00:00:00Z') - Date.parse(entrada + 'T00:00:00Z')) / 86400000);
}

/** Valida o período pedido. Devolve null se estiver ok, ou um código de erro. */
export function validarPeriodo(entrada, saida, hoje) {
  if (!ehDataIso(entrada) || !ehDataIso(saida)) return 'data_invalida';
  if (entrada < hoje) return 'entrada_no_passado';
  const noites = noitesEntre(entrada, saida);
  if (noites < 1) return 'saida_antes_da_entrada';
  if (noites > MAX_NOITES) return 'estadia_longa_demais';
  return null;
}

export function calcularValor({ entrada, saida, temInsignia }) {
  const noites = noitesEntre(entrada, saida);
  const bruto = noites * DIARIA_LUAS;
  let desconto = 0;
  if (temInsignia) desconto += DESCONTO_INSIGNIA_PCT;
  if (noites >= 7) desconto += DESCONTO_SEMANA_PCT;
  desconto = Math.min(desconto, DESCONTO_MAXIMO_PCT);
  const total = Math.round(bruto * (100 - desconto) / 100);
  return { noites, bruto, descontoPct: desconto, total };
}

// Status e transições permitidas.
export const STATUS = ['pendente', 'aprovada', 'recusada', 'cancelada', 'em_estadia', 'finalizada'];
export const STATUS_QUE_OCUPAM_VAGA = ['pendente', 'aprovada', 'em_estadia'];

export const TRANSICOES = {
  pendente:   ['aprovada', 'recusada', 'cancelada'],
  aprovada:   ['em_estadia', 'cancelada'],
  em_estadia: ['finalizada'],
  recusada:   [],
  cancelada:  [],
  finalizada: [],
};

export function podeTransicionar(de, para) {
  return (TRANSICOES[de] ?? []).includes(para);
}

/** Ação de staff → status de destino. */
export const ACAO_PARA_STATUS = {
  aprovar: 'aprovada',
  recusar: 'recusada',
  checkin: 'em_estadia',
  checkout: 'finalizada',
  cancelar: 'cancelada',
};

/** Check-in só vale a partir do dia de entrada. */
export function podeFazerCheckin(entrada, hoje) {
  return hoje >= entrada;
}

/** 1 nível por noite efetivamente cumprida, com teto por estadia. */
export function niveisGanhos(entrada, saida, hojeNoCheckout) {
  const ate = hojeNoCheckout < saida ? hojeNoCheckout : saida;
  const noites = Math.max(0, noitesEntre(entrada, ate));
  return Math.min(noites, NIVEIS_MAXIMOS_POR_ESTADIA);
}
