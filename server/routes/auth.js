import { hashSenha, conferirSenha, assinarToken, validarCadastro } from '../auth.js';
import { erro } from '../http.js';

const tentativas = new Map(); // limitador simples de tentativas de login (em memória)
function limitarLogin(chave, agora) {
  const janela = 15 * 60000;
  const lista = (tentativas.get(chave) ?? []).filter((t) => agora - t < janela);
  if (lista.length >= 10) throw erro(429, 'muitas_tentativas', 'Muitas tentativas. Tente novamente em alguns minutos.');
  lista.push(agora);
  tentativas.set(chave, lista);
}

export async function usuarioPublico(pool, id) {
  const { rows: [u] } = await pool.query(
    `SELECT u.id, u.nome, u.email, u.papel, u.tema, i.conquistada_em AS insignia_em
     FROM usuarios u LEFT JOIN insignias i ON i.usuario_id = u.id WHERE u.id = $1`, [id]);
  if (!u) return null;
  return { id: u.id, nome: u.nome, email: u.email, papel: u.papel, tema: u.tema, insignia: u.insignia_em ? { conquistada_em: u.insignia_em } : null };
}

export function registrar(r, ctx) {
  const { pool, config } = ctx;

  r.post('/api/auth/cadastro', async (c) => {
    validarCadastro(c.body);
    const email = c.body.email.trim().toLowerCase();
    // O e-mail da Líder é reservado: ninguém pode ocupá-lo antes de a conta existir.
    if (config.liderEmail && email === config.liderEmail.trim().toLowerCase()) throw erro(409, 'email_em_uso', 'Já existe uma conta com esse e-mail.');
    try {
      const { rows: [u] } = await pool.query(
        'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1,$2,$3) RETURNING id, papel',
        [c.body.nome.trim(), email, await hashSenha(c.body.senha)]);
      const token = assinarToken({ sub: u.id }, config.segredo, config.tokenHoras, c.agora);
      return [201, { token, usuario: await usuarioPublico(pool, u.id) }];
    } catch (e) {
      if (e.code === '23505') throw erro(409, 'email_em_uso', 'Já existe uma conta com esse e-mail.');
      throw e;
    }
  }, { auth: false });

  r.post('/api/auth/login', async (c) => {
    const email = String(c.body.email ?? '').trim().toLowerCase();
    limitarLogin(`${c.ip}|${email}`, c.agora.getTime());
    const { rows: [u] } = await pool.query('SELECT id, senha_hash FROM usuarios WHERE lower(email) = $1', [email]);
    // Sempre calcula o hash, para não revelar por tempo se o e-mail existe.
    const ok = await conferirSenha(String(c.body.senha ?? ''), u?.senha_hash ?? 'scrypt$00$00');
    if (!u || !ok) throw erro(401, 'credenciais_invalidas', 'E-mail ou senha incorretos.');
    const token = assinarToken({ sub: u.id }, config.segredo, config.tokenHoras, c.agora);
    return { token, usuario: await usuarioPublico(pool, u.id) };
  }, { auth: false });

  r.get('/api/me', async (c) => ({ usuario: await usuarioPublico(pool, c.user.id) }));

  r.patch('/api/me/senha', async (c) => {
    const { senha_atual: atual, senha_nova: nova } = c.body;
    const minimo = c.user.papel === 'treinador' ? 8 : 12;
    if (typeof nova !== 'string' || nova.length < minimo || nova.length > 100) throw erro(400, 'senha_invalida', `A nova senha precisa ter de ${minimo} a 100 caracteres.`);
    limitarLogin(`senha|${c.user.id}`, c.agora.getTime());
    const { rows: [u] } = await pool.query('SELECT senha_hash FROM usuarios WHERE id = $1', [c.user.id]);
    if (!(await conferirSenha(String(atual ?? ''), u.senha_hash))) throw erro(403, 'senha_incorreta', 'A senha atual não confere.');
    await pool.query('UPDATE usuarios SET senha_hash = $2 WHERE id = $1', [c.user.id, await hashSenha(nova)]);
    return { ok: true };
  });

  r.patch('/api/me', async (c) => {
    const { nome, tema } = c.body;
    if (nome !== undefined && (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 60)) throw erro(400, 'nome_invalido', 'Nome inválido.');
    if (tema !== undefined && !['escuro', 'claro'].includes(tema)) throw erro(400, 'tema_invalido', 'Tema inválido.');
    await pool.query('UPDATE usuarios SET nome = COALESCE($2, nome), tema = COALESCE($3, tema) WHERE id = $1',
      [c.user.id, nome?.trim() ?? null, tema ?? null]);
    return { usuario: await usuarioPublico(pool, c.user.id) };
  });
}
