// Regras dos desafios contra a Líder.

export const ANTECEDENCIA_MINIMA_MIN = 60;
export const HORARIOS_LOCAIS = ['14:00', '15:00', '16:00', '17:00'];
export const DIAS_DE_ATENDIMENTO = [2, 3, 4, 5, 6]; // terça a sábado (0 = domingo)
export const FUSO = '-03:00';

/** Gera os instantes (ISO, UTC) dos horários da Líder para os próximos `dias` a partir de `hojeIso`. */
export function gerarHorarios(hojeIso, dias) {
  const out = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date(Date.parse(hojeIso + 'T00:00:00Z') + i * 86400000);
    if (!DIAS_DE_ATENDIMENTO.includes(d.getUTCDay())) continue;
    const dia = d.toISOString().slice(0, 10);
    for (const h of HORARIOS_LOCAIS) out.push(new Date(`${dia}T${h}:00${FUSO}`).toISOString());
  }
  return out;
}

/**
 * Valida um agendamento. Devolve null se estiver ok ou um código de erro.
 * - criaturaHospedada: a criatura tem estadia (aprovada ou em andamento) cobrindo o dia do desafio
 * - jaTemDesafio: o treinador já tem outro desafio agendado
 */
export function validarAgendamento({ inicio, agora, criaturaHospedada, jaTemDesafio }) {
  if (Date.parse(inicio) - agora.getTime() < ANTECEDENCIA_MINIMA_MIN * 60000) return 'horario_muito_proximo';
  if (criaturaHospedada) return 'criatura_hospedada_nao_luta';
  if (jaTemDesafio) return 'ja_tem_desafio_agendado';
  return null;
}

/** Dia (YYYY-MM-DD) no fuso da vila, para cruzar com as datas da creche. */
export function diaLocal(instanteIso) {
  const ms = Date.parse(instanteIso) - 3 * 3600000;
  return new Date(ms).toISOString().slice(0, 10);
}
