import { CAPITULOS } from '../data/lendas.js';

const TIPOS = ['lunar', 'penumbra', 'nevoa', 'cristal', 'raiz', 'mare', 'engrenagem'];

/** `p` = progresso do jogador: { capturados, tipos: Set|array, insignia, estadias, especial }. */
export function desbloqueado(cond, p) {
  const tipos = new Set(p.tipos);
  if (cond.capturados !== undefined && p.capturados < cond.capturados) return false;
  if (cond.tipo && !tipos.has(cond.tipo)) return false;
  if (cond.insignia && !p.insignia) return false;
  if (cond.estadias !== undefined && p.estadias < cond.estadias) return false;
  if (cond.todos_tipos && !TIPOS.every((t) => tipos.has(t))) return false;
  if (cond.especial && !p.especial) return false;
  return true;
}

/** Capítulos trancados só mostram a ordem, o tipo e a dica: o texto não sai do servidor. */
export function montarLendas(p) {
  const capitulos = CAPITULOS.map((c, i) => {
    const aberto = desbloqueado(c.condicao, p);
    return aberto
      ? { id: c.id, ordem: i + 1, tipo: c.tipo, titulo: c.titulo, desbloqueado: true, texto: c.texto, misterio: c.misterio }
      : { id: c.id, ordem: i + 1, tipo: c.tipo, titulo: '???', desbloqueado: false, dica: c.dica };
  });
  return { capitulos, abertos: capitulos.filter((c) => c.desbloqueado).length, total: capitulos.length };
}
