export class HttpError extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem || codigo);
    this.status = status;
    this.codigo = codigo;
  }
}

export const erro = (status, codigo, mensagem) => new HttpError(status, codigo, mensagem);

export function enviarJson(res, status, corpo) {
  const dados = JSON.stringify(corpo);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(dados),
    'Cache-Control': 'no-store',
  });
  res.end(dados);
}

export async function lerJson(req, limite = 64 * 1024) {
  const partes = [];
  let total = 0;
  for await (const p of req) {
    total += p.length;
    if (total > limite) throw erro(413, 'corpo_grande_demais', 'Corpo da requisição grande demais.');
    partes.push(p);
  }
  if (!total) return {};
  try {
    const v = JSON.parse(Buffer.concat(partes).toString('utf8'));
    if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new Error();
    return v;
  } catch {
    throw erro(400, 'json_invalido', 'JSON inválido.');
  }
}

export function inteiro(valor, campo) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw erro(400, 'campo_invalido', `Campo inválido: ${campo}.`);
  return n;
}
