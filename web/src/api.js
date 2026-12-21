const CHAVE = 'eclipse_token';

export const token = {
  ler: () => localStorage.getItem(CHAVE),
  salvar: (t) => localStorage.setItem(CHAVE, t),
  limpar: () => localStorage.removeItem(CHAVE),
};

export class ErroApi extends Error {
  constructor(status, codigo, mensagem) { super(mensagem); this.status = status; this.codigo = codigo; }
}

export async function api(metodo, caminho, corpo) {
  const t = token.ler();
  let r;
  try {
    r = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'rede', 'Sem conexão com o servidor.');
  }
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroApi(r.status, json.erro?.codigo, json.erro?.mensagem ?? 'Algo deu errado.');
  return json;
}

export const get = (c) => api('GET', c);
export const post = (c, b = {}) => api('POST', c, b);
export const patch = (c, b = {}) => api('PATCH', c, b);
export const del = (c) => api('DELETE', c);
