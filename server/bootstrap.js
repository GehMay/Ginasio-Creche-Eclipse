import { hashSenha } from './auth.js';

export const SENHA_MIN_LIDER = 12;

/** Cria a conta da Líder (a única com poderes totais) a partir de variáveis de ambiente.
 *  Nunca promove uma conta existente e nunca sobrescreve a senha de uma conta já criada. */
export async function garantirLider(pool, config) {
  if (!config.liderEmail && !config.liderSenha) return { estado: 'desativado' };
  if (!config.liderEmail || !config.liderSenha) return { estado: 'incompleto' };
  if (config.liderSenha.length < SENHA_MIN_LIDER) return { estado: 'senha_fraca' };
  const email = config.liderEmail.trim().toLowerCase();
  const { rows: [existe] } = await pool.query('SELECT papel FROM usuarios WHERE lower(email) = $1', [email]);
  if (existe) return { estado: existe.papel === 'lider' ? 'ja_existe' : 'email_ocupado' };
  await pool.query("INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES ('Selene', $1, $2, 'lider')", [email, await hashSenha(config.liderSenha)]);
  return { estado: 'criada' };
}
