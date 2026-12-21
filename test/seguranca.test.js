import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';
import { garantirLider } from '../server/bootstrap.js';

let t;
before(async () => { t = await iniciar(); t.config.liderEmail = 'chefe@vila.test'; });
after(async () => { await t.encerrar(); });

test('cadastro público nunca cria Líder ou equipe, mesmo pedindo', async () => {
  const r = await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'Esperta', email: 'esperta@teste.com', senha: 'senha-segura-123', papel: 'lider' } });
  assert.equal(r.status, 201);
  assert.equal(r.json.usuario.papel, 'treinador');
  const eu = await t.chamar('PATCH', '/api/me', { token: r.json.token, corpo: { papel: 'lider', nome: 'Esperta' } });
  assert.equal(eu.json.usuario.papel, 'treinador', 'o perfil não altera o papel');
});

test('treinador comum não alcança nenhuma rota da Líder', async () => {
  const u = await t.criarUsuario('Comum');
  const rotas = [
    ['POST', '/api/lider/conceder', { usuario_id: u.id, especie_id: 5, motivo: 'tentativa' }],
    ['GET', '/api/lider/treinadores'], ['GET', '/api/lider/concessoes'],
    ['POST', '/api/lider/horarios/gerar', {}], ['POST', '/api/lider/equipe', { email: 'x@y.com' }],
  ];
  for (const [m, p, corpo] of rotas) assert.equal((await t.chamar(m, p, { token: u.token, corpo })).status, 403, `${m} ${p}`);
  assert.equal((await t.chamar('POST', '/api/lider/conceder', { corpo: {} })).status, 401, 'sem login');
});

test('a equipe aprova reservas, mas não concede lumis nem promove ninguém', async () => {
  const eq = await t.criarUsuario('Equipe', 'equipe');
  const u = await t.criarUsuario('Alvo');
  assert.equal((await t.chamar('POST', '/api/lider/conceder', { token: eq.token, corpo: { usuario_id: u.id, especie_id: 5, motivo: 'tentativa' } })).status, 403);
  assert.equal((await t.chamar('POST', '/api/lider/equipe', { token: eq.token, corpo: { email: 'qualquer@x.com' } })).status, 403);
});

test('o e-mail da Líder é reservado no cadastro', async () => {
  const r = await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'Intrusa', email: 'CHEFE@vila.test', senha: 'senha-segura-123' } });
  assert.equal(r.status, 409);
});

test('conta da Líder: senha fraca recusada, criada uma vez, nunca sobrescrita nem promovendo outra conta', async () => {
  const cfg = { liderEmail: 'chefe@vila.test', liderSenha: 'curta' };
  assert.equal((await garantirLider(t.pool, cfg)).estado, 'senha_fraca');
  assert.equal((await garantirLider(t.pool, { liderEmail: 'chefe@vila.test' })).estado, 'incompleto');
  assert.equal((await garantirLider(t.pool, {})).estado, 'desativado');
  cfg.liderSenha = 'uma-senha-bem-longa-123';
  assert.equal((await garantirLider(t.pool, cfg)).estado, 'criada');
  const login = await t.chamar('POST', '/api/auth/login', { corpo: { email: 'chefe@vila.test', senha: 'uma-senha-bem-longa-123' } });
  assert.equal(login.json.usuario.papel, 'lider');
  assert.equal((await garantirLider(t.pool, { ...cfg, liderSenha: 'outra-senha-bem-longa-9' })).estado, 'ja_existe');
  assert.equal((await t.chamar('POST', '/api/auth/login', { corpo: { email: 'chefe@vila.test', senha: 'uma-senha-bem-longa-123' } })).status, 200, 'a senha não foi trocada');
  const comum = await t.criarUsuario('Ocupante');
  assert.equal((await garantirLider(t.pool, { liderEmail: comum.email, liderSenha: 'uma-senha-bem-longa-123' })).estado, 'email_ocupado');
  const eu = await t.chamar('GET', '/api/me', { token: comum.token });
  assert.equal(eu.json.usuario.papel, 'treinador');
});

test('troca de senha exige a atual e força 12+ caracteres para a Líder', async () => {
  const login = await t.chamar('POST', '/api/auth/login', { corpo: { email: 'chefe@vila.test', senha: 'uma-senha-bem-longa-123' } });
  const tk = login.json.token;
  assert.equal((await t.chamar('PATCH', '/api/me/senha', { token: tk, corpo: { senha_atual: 'errada', senha_nova: 'nova-senha-bem-longa-1' } })).status, 403);
  assert.equal((await t.chamar('PATCH', '/api/me/senha', { token: tk, corpo: { senha_atual: 'uma-senha-bem-longa-123', senha_nova: 'curta' } })).status, 400);
  assert.equal((await t.chamar('PATCH', '/api/me/senha', { token: tk, corpo: { senha_atual: 'uma-senha-bem-longa-123', senha_nova: 'nova-senha-bem-longa-1' } })).status, 200);
  assert.equal((await t.chamar('POST', '/api/auth/login', { corpo: { email: 'chefe@vila.test', senha: 'nova-senha-bem-longa-1' } })).status, 200);
  assert.equal((await t.chamar('POST', '/api/auth/login', { corpo: { email: 'chefe@vila.test', senha: 'uma-senha-bem-longa-123' } })).status, 401);
});
