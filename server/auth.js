import { randomBytes, scrypt, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { erro } from './http.js';

const scryptAsync = promisify(scrypt);

// Senhas: scrypt com sal aleatório. Formato: scrypt$<sal hex>$<hash hex>
export async function hashSenha(senha) {
  const sal = randomBytes(16);
  const hash = await scryptAsync(senha, sal, 64);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

export async function conferirSenha(senha, armazenado) {
  const [alg, salHex, hashHex] = String(armazenado).split('$');
  if (alg !== 'scrypt' || !salHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const obtido = await scryptAsync(senha, Buffer.from(salHex, 'hex'), esperado.length);
  return timingSafeEqual(esperado, obtido);
}

const b64 = (b) => Buffer.from(b).toString('base64url');

// Token assinado com HMAC-SHA256: <payload base64url>.<assinatura>
export function assinarToken(payload, segredo, horas, agora = new Date()) {
  const corpo = b64(JSON.stringify({ ...payload, exp: Math.floor(agora.getTime() / 1000) + horas * 3600 }));
  const sig = createHmac('sha256', segredo).update(corpo).digest('base64url');
  return `${corpo}.${sig}`;
}

export function verificarToken(token, segredo, agora = new Date()) {
  if (typeof token !== 'string') return null;
  const [corpo, sig] = token.split('.');
  if (!corpo || !sig) return null;
  const esperado = createHmac('sha256', segredo).update(corpo).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8'));
    return p.exp > Math.floor(agora.getTime() / 1000) ? p : null;
  } catch {
    return null;
  }
}

export function validarCadastro({ nome, email, senha }) {
  if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 60) throw erro(400, 'nome_invalido', 'Informe um nome de 2 a 60 caracteres.');
  if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) throw erro(400, 'email_invalido', 'E-mail inválido.');
  if (typeof senha !== 'string' || senha.length < 8 || senha.length > 100) throw erro(400, 'senha_invalida', 'A senha precisa ter de 8 a 100 caracteres.');
}
