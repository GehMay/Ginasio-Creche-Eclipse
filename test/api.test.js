import { nomeOriginal } from '../server/rules/nomes.js';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';

let t;
before(async () => { t = await iniciar({ vagas: 2 }); });
after(async () => { await t.encerrar(); });

test('autenticação: cadastro, login, perfil e erros', async () => {
  const c = await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'Ana', email: 'Ana@Teste.com', senha: 'senha-segura-123' } });
  assert.equal(c.status, 201);
  assert.ok(c.json.token);
  assert.equal(c.json.usuario.email, 'ana@teste.com');
  assert.equal(c.json.usuario.papel, 'treinador');
  assert.equal(c.json.usuario.senha_hash, undefined, 'nunca expõe o hash');

  assert.equal((await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'Ana', email: 'ANA@teste.com', senha: 'senha-segura-123' } })).status, 409, 'e-mail repetido');
  assert.equal((await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'A', email: 'x@y.com', senha: 'senha-segura-123' } })).json.erro.codigo, 'nome_invalido');
  assert.equal((await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'Ana', email: 'invalido', senha: 'senha-segura-123' } })).json.erro.codigo, 'email_invalido');
  assert.equal((await t.chamar('POST', '/api/auth/cadastro', { corpo: { nome: 'Ana', email: 'n@y.com', senha: 'curta' } })).json.erro.codigo, 'senha_invalida');

  const l = await t.chamar('POST', '/api/auth/login', { corpo: { email: 'ana@teste.com', senha: 'senha-segura-123' } });
  assert.equal(l.status, 200);
  assert.equal((await t.chamar('POST', '/api/auth/login', { corpo: { email: 'ana@teste.com', senha: 'errada-errada' } })).status, 401);
  assert.equal((await t.chamar('POST', '/api/auth/login', { corpo: { email: 'naoexiste@teste.com', senha: 'senha-segura-123' } })).status, 401);

  const me = await t.chamar('GET', '/api/me', { token: l.json.token });
  assert.equal(me.json.usuario.nome, 'Ana');
  const p = await t.chamar('PATCH', '/api/me', { token: l.json.token, corpo: { tema: 'claro', nome: 'Ana Lua' } });
  assert.equal(p.json.usuario.tema, 'claro');
  assert.equal((await t.chamar('PATCH', '/api/me', { token: l.json.token, corpo: { tema: 'neon' } })).status, 400);

  assert.equal((await t.chamar('GET', '/api/me')).status, 401);
  assert.equal((await t.chamar('GET', '/api/me', { token: 'lixo' })).status, 401);
  assert.equal((await t.chamar('POST', '/api/auth/login', { corpo: undefined })).status, 401);
});

test('segurança básica: cabeçalhos, método, rota inexistente e JSON inválido', async () => {
  const r = await t.chamar('GET', '/saude');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal((await t.chamar('GET', '/api/nao-existe')).status, 404);
  assert.equal((await t.chamar('PUT', '/api/ranking')).status, 405);
  const u = await t.criarUsuario('Json');
  const ruim = await fetch(t.base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nao e json' });
  assert.equal(ruim.status, 400);
  assert.equal((await ruim.json()).erro.codigo, 'json_invalido');
  const grande = await fetch(t.base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ x: 'a'.repeat(70000) }) });
  assert.equal(grande.status, 413);
  assert.ok(u.token);
});

test('Meu Time: busca na PokeAPI com cache, limite e tipos derivados', async () => {
  const u = await t.criarUsuario('Bia');
  assert.equal((await t.chamar('GET', '/api/especies/busca?q=cri', {})).status, 401);
  const nome3 = nomeOriginal(3);
  const b = await t.chamar('GET', `/api/especies/busca?q=${nome3.toLowerCase()}`, { token: u.token });
  assert.ok(b.json.resultados.some((x) => x.id === 3 && x.nome === nome3), 'busca pelo nome original');
  assert.equal((await t.chamar('GET', '/api/especies/busca?q=criat', { token: u.token })).json.resultados.length, 0, 'o nome vindo da PokeAPI não é exposto');
  const antes = t.pokeapi.chamadas.length;
  await t.chamar('GET', `/api/especies/busca?q=${nome3.toLowerCase()}`, { token: u.token });
  assert.equal(t.pokeapi.chamadas.length, antes, 'catálogo vem do cache, sem nova chamada');
  assert.deepEqual((await t.chamar('GET', '/api/especies/busca?q=a', { token: u.token })).json.resultados, [], 'busca curta demais');
  assert.deepEqual((await t.chamar('GET', "/api/especies/busca?q=%27%3B%20DROP%20TABLE", { token: u.token })).json.resultados, [], 'entrada maliciosa é neutralizada');

  const e = await t.chamar('GET', '/api/especies/6', { token: u.token });
  assert.equal(e.json.especie.habitat, null);
  assert.equal(e.json.especie.tipo, 'raiz', 'sem habitat usa a cor');
  const n = t.pokeapi.chamadas.length;
  await t.chamar('GET', '/api/especies/6', { token: u.token });
  assert.equal(t.pokeapi.chamadas.length, n, 'espécie vem do cache');
  assert.equal((await t.chamar('GET', '/api/especies/999', { token: u.token })).status, 404);
  assert.equal((await t.chamar('GET', '/api/especies/abc', { token: u.token })).status, 400);

  const c1 = await t.adicionarCriatura(u.token, 2, 'Sombra');
  assert.equal(c1.tipo, 'penumbra');
  assert.equal(c1.nivel, 1);
  for (let i = 3; i <= 7; i++) await t.adicionarCriatura(u.token, i);
  const cheio = await t.chamar('POST', '/api/time', { token: u.token, corpo: { especie_id: 8 } });
  assert.equal(cheio.status, 409);
  assert.equal(cheio.json.erro.codigo, 'time_cheio');

  t.pokeapi.falhar = true; // API fora do ar: o que já está no cache continua funcionando
  assert.equal((await t.chamar('GET', '/api/especies/2', { token: u.token })).status, 200);
  assert.equal((await t.chamar('GET', '/api/time', { token: u.token })).json.criaturas.length, 6);
  t.pokeapi.falhar = false;

  const tipos = await t.chamar('GET', '/api/tipos');
  assert.equal(tipos.json.tipos.length, 7);
  assert.deepEqual(tipos.json.tipos_da_lider, ['lunar', 'penumbra']);
});

test('Meu Time: criaturas são privadas de cada treinador', async () => {
  const a = await t.criarUsuario('Caio');
  const b = await t.criarUsuario('Dani');
  const ca = await t.adicionarCriatura(a.token, 1);
  assert.equal((await t.chamar('DELETE', `/api/time/${ca.id}`, { token: b.token })).status, 404);
  assert.equal((await t.chamar('PATCH', `/api/time/${ca.id}`, { token: b.token, corpo: { apelido: 'roubada' } })).status, 404);
  assert.equal((await t.chamar('PATCH', `/api/time/${ca.id}`, { token: a.token, corpo: { apelido: 'Verdinha' } })).json.criatura.apelido, 'Verdinha');
  assert.equal((await t.chamar('DELETE', `/api/time/${ca.id}`, { token: a.token })).status, 200);
});

test('creche: reserva, sobreposição, vagas e orçamento', async () => {
  const u = await t.criarUsuario('Eva');
  const c = await t.adicionarCriatura(u.token, 4);
  const orc = await t.chamar('POST', '/api/creche/orcamento', { token: u.token, corpo: { entrada: '2026-12-22', saida: '2026-12-25' } });
  assert.deepEqual(orc.json.orcamento, { noites: 3, bruto: 120, descontoPct: 0, total: 120 });

  const r1 = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2026-12-22', saida: '2026-12-25' } });
  assert.equal(r1.status, 201);
  assert.equal(r1.json.reserva.status, 'pendente');
  assert.equal(r1.json.reserva.valor_total, 120);

  const sobre = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2026-12-24', saida: '2026-12-27' } });
  assert.equal(sobre.status, 409);
  assert.equal(sobre.json.erro.codigo, 'criatura_ja_reservada');
  const colada = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2026-12-25', saida: '2026-12-27' } });
  assert.equal(colada.status, 201, 'sair no dia em que outra reserva começa não é sobreposição');

  assert.equal((await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2026-12-10', saida: '2026-12-12' } })).json.erro.codigo, 'entrada_no_passado');
  assert.equal((await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2026-12-29', saida: '2026-12-29' } })).json.erro.codigo, 'saida_antes_da_entrada');

  // Limite de vagas (2 por dia): outra pessoa ocupa a 2ª vaga em 22–25, a 3ª é negada.
  const o = await t.criarUsuario('Fabi');
  const o2 = await t.adicionarCriatura(o.token, 5);
  assert.equal((await t.chamar('POST', '/api/reservas', { token: o.token, corpo: { criatura_id: o2.id, entrada: '2026-12-22', saida: '2026-12-24' } })).status, 201);
  const g = await t.criarUsuario('Gabi');
  const g2 = await t.adicionarCriatura(g.token, 1);
  const lotada = await t.chamar('POST', '/api/reservas', { token: g.token, corpo: { criatura_id: g2.id, entrada: '2026-12-23', saida: '2026-12-26' } });
  assert.equal(lotada.status, 409);
  assert.equal(lotada.json.erro.codigo, 'sem_vagas');
  assert.match(lotada.json.erro.mensagem, /2026-12-23/);
  assert.equal((await t.chamar('POST', '/api/reservas', { token: g.token, corpo: { criatura_id: g2.id, entrada: '2026-12-26', saida: '2026-12-28' } })).status, 201, 'fora do dia lotado há vaga');

  // Quem não é dono da criatura não reserva.
  assert.equal((await t.chamar('POST', '/api/reservas', { token: g.token, corpo: { criatura_id: c.id, entrada: '2027-01-10', saida: '2027-01-12' } })).status, 404);

  const cal = await t.chamar('GET', '/api/creche/calendario?mes=2026-12', { token: u.token });
  const d23 = cal.json.dias.find((d) => d.dia === '2026-12-23');
  assert.equal(d23.ocupadas, 2);
  assert.equal(d23.livres, 0);
  assert.equal(cal.json.dias.length, 31);
  assert.equal((await t.chamar('GET', '/api/creche/calendario?mes=2026-13', { token: u.token })).status, 400);
});

test('creche: vagas respeitadas sob concorrência (transação + trava)', async () => {
  const usuarios = [];
  for (let i = 0; i < 6; i++) {
    const u = await t.criarUsuario(`Conc${i}`);
    usuarios.push({ u, c: await t.adicionarCriatura(u.token, 7) });
  }
  const resp = await Promise.all(usuarios.map(({ u, c }) =>
    t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2027-02-01', saida: '2027-02-03' } })));
  assert.equal(resp.filter((r) => r.status === 201).length, 2, 'exatamente 2 vagas');
  assert.equal(resp.filter((r) => r.status === 409).length, 4);
  const { rows } = await t.pool.query("SELECT count(*) AS n FROM reservas WHERE entrada = '2027-02-01'");
  assert.equal(rows[0].n, 2);
});

test('creche: ciclo de vida, permissões, níveis e diário', async () => {
  t.config.vagasPorDia = 10; // este teste não é sobre vagas
  const u = await t.criarUsuario('Hugo');
  const eq = await t.criarUsuario('Equipe1', 'equipe');
  const c = await t.adicionarCriatura(u.token, 8);
  const { json: { reserva } } = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2026-12-21', saida: '2026-12-24' } });
  const acao = (a, token) => t.chamar('POST', `/api/reservas/${reserva.id}/${a}`, { token });

  assert.equal((await acao('aprovar', u.token)).status, 403, 'treinador não aprova');
  assert.equal((await acao('checkin', eq.token)).json.erro.codigo, 'transicao_invalida', 'sem aprovar não há check-in');
  assert.equal((await acao('checkout', eq.token)).json.erro.codigo, 'transicao_invalida');
  assert.equal((await acao('dancar', eq.token)).status, 404);
  assert.equal((await acao('aprovar', eq.token)).json.reserva.status, 'aprovada');
  assert.equal((await acao('aprovar', eq.token)).status, 409, 'não aprova duas vezes');
  assert.equal((await acao('checkout', eq.token)).json.erro.codigo, 'transicao_invalida', 'aprovada ainda não fez check-in');

  const d = await t.chamar('POST', `/api/reservas/${reserva.id}/diario`, { token: eq.token, corpo: { texto: 'Chegou cedo.' } });
  assert.equal(d.status, 409, 'diário só durante a estadia');

  assert.equal((await acao('checkin', eq.token)).json.reserva.status, 'em_estadia');
  const lista = await t.chamar('GET', '/api/time', { token: u.token });
  assert.equal(lista.json.criaturas[0].hospedada, true);
  assert.equal((await t.chamar('POST', `/api/reservas/${reserva.id}/diario`, { token: u.token, corpo: { texto: 'oi' } })).status, 403);
  assert.equal((await t.chamar('POST', `/api/reservas/${reserva.id}/diario`, { token: eq.token, corpo: { texto: '   ' } })).status, 400);
  assert.equal((await t.chamar('POST', `/api/reservas/${reserva.id}/diario`, { token: eq.token, corpo: { texto: 'Brincou no jardim lunar.' } })).status, 201);
  assert.equal((await acao('cancelar', u.token)).status, 409, 'estadia em andamento não se cancela');

  t.relogio.agora = new Date('2026-12-24T15:00:00Z');
  const fim = await acao('checkout', eq.token);
  assert.equal(fim.json.reserva.status, 'finalizada');
  assert.equal(fim.json.reserva.niveis_ganhos, 3);
  const depois = await t.chamar('GET', '/api/time', { token: u.token });
  assert.equal(depois.json.criaturas[0].nivel, 4, '1 + 3 noites');
  assert.equal(depois.json.criaturas[0].hospedada, false);

  const det = await t.chamar('GET', `/api/reservas/${reserva.id}`, { token: u.token });
  assert.ok(det.json.diario.length >= 4);
  assert.ok(det.json.diario.some((x) => x.texto === 'Brincou no jardim lunar.'));
  const outro = await t.criarUsuario('Intruso');
  assert.equal((await t.chamar('GET', `/api/reservas/${reserva.id}`, { token: outro.token })).status, 404, 'estadia é privada');
  assert.equal((await t.chamar('GET', '/api/reservas?todas=1', { token: u.token })).status, 403);
  assert.ok((await t.chamar('GET', '/api/reservas?todas=1', { token: eq.token })).json.reservas.length > 3);
  assert.equal((await t.chamar('GET', '/api/reservas', { token: u.token })).json.reservas.length, 1);
  t.relogio.agora = new Date('2026-12-21T12:00:00Z');
});

test('creche: check-in não vale antes do dia de entrada; recusa e cancelamento liberam a vaga', async () => {
  const u = await t.criarUsuario('Iris');
  const eq = await t.criarUsuario('Equipe2', 'equipe');
  const c = await t.adicionarCriatura(u.token, 3);
  const { json: { reserva } } = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2027-03-10', saida: '2027-03-12' } });
  await t.chamar('POST', `/api/reservas/${reserva.id}/aprovar`, { token: eq.token });
  const cedo = await t.chamar('POST', `/api/reservas/${reserva.id}/checkin`, { token: eq.token });
  assert.equal(cedo.json.erro.codigo, 'checkin_antes_da_entrada');
  assert.equal((await t.chamar('POST', `/api/reservas/${reserva.id}/cancelar`, { token: u.token })).json.reserva.status, 'cancelada');
  const nova = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c.id, entrada: '2027-03-10', saida: '2027-03-12' } });
  assert.equal(nova.status, 201, 'cancelada não bloqueia o período');
  assert.equal((await t.chamar('POST', `/api/reservas/${nova.json.reserva.id}/recusar`, { token: eq.token })).json.reserva.status, 'recusada');
  assert.equal((await t.chamar('POST', `/api/reservas/${nova.json.reserva.id}/aprovar`, { token: eq.token })).status, 409, 'recusada é final');
});

test('desafios + creche: regras cruzadas, resultado, insígnia e desconto', async () => {
  t.config.vagasPorDia = 10;
  const lider = await t.criarUsuario('Selene', 'lider');
  const eq = await t.criarUsuario('Equipe3', 'equipe');
  const u = await t.criarUsuario('Joao');
  const c1 = await t.adicionarCriatura(u.token, 2);
  const c2 = await t.adicionarCriatura(u.token, 5);

  assert.equal((await t.chamar('POST', '/api/lider/horarios/gerar', { token: u.token, corpo: {} })).status, 403);
  assert.equal((await t.chamar('POST', '/api/lider/horarios/gerar', { token: eq.token, corpo: {} })).status, 403, 'só a Líder cria a agenda');
  const g = await t.chamar('POST', '/api/lider/horarios/gerar', { token: lider.token, corpo: { dias: 14 } });
  assert.ok(g.json.criados >= 20);
  assert.equal((await t.chamar('POST', '/api/lider/horarios/gerar', { token: lider.token, corpo: { dias: 14 } })).json.criados, 0, 'idempotente');

  const hs = (await t.chamar('GET', '/api/desafios/horarios', { token: u.token })).json.horarios;
  assert.ok(hs.length >= 20);
  const [h1, h2, h3] = hs;

  // Hospedada (estadia aprovada cobrindo o dia do desafio) não luta.
  const { json: { reserva } } = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c1.id, entrada: '2026-12-22', saida: '2026-12-24' } });
  await t.chamar('POST', `/api/reservas/${reserva.id}/aprovar`, { token: eq.token });
  const neg = await t.chamar('POST', '/api/desafios', { token: u.token, corpo: { criatura_id: c1.id, horario_id: h1.id } });
  assert.equal(neg.status, 409);
  assert.equal(neg.json.erro.codigo, 'criatura_hospedada_nao_luta');

  const ok = await t.chamar('POST', '/api/desafios', { token: u.token, corpo: { criatura_id: c2.id, horario_id: h1.id } });
  assert.equal(ok.status, 201);
  assert.ok(['vantagem', 'desvantagem', 'neutra'].includes(ok.json.desafio.dica));
  assert.equal(ok.json.desafio.dica, 'vantagem', 'tipo lunar contra os tipos da Líder (lunar/penumbra) → vantagem sobre penumbra');
  assert.equal((await t.chamar('POST', '/api/desafios', { token: u.token, corpo: { criatura_id: c2.id, horario_id: h2.id } })).json.erro.codigo, 'ja_tem_desafio_agendado');

  const outro = await t.criarUsuario('Kaue');
  const ck = await t.adicionarCriatura(outro.token, 6);
  assert.equal((await t.chamar('POST', '/api/desafios', { token: outro.token, corpo: { criatura_id: ck.id, horario_id: h1.id } })).json.erro.codigo, 'horario_ocupado');
  assert.ok(!(await t.chamar('GET', '/api/desafios/horarios', { token: u.token })).json.horarios.some((h) => h.id === h1.id), 'horário ocupado some da lista');

  // Regra cruzada inversa: criatura com desafio marcado não pode ser reservada no período.
  const dia = new Date(h1.inicio).toISOString().slice(0, 10);
  const prox = new Date(Date.parse(dia) + 2 * 86400000).toISOString().slice(0, 10);
  const bloqueio = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c2.id, entrada: dia, saida: prox } });
  assert.equal(bloqueio.json.erro.codigo, 'criatura_com_desafio_no_periodo');

  // Horário muito próximo.
  t.relogio.agora = new Date(new Date(h2.inicio).getTime() - 30 * 60000);
  assert.equal((await t.chamar('POST', '/api/desafios', { token: outro.token, corpo: { criatura_id: ck.id, horario_id: h2.id } })).json.erro.codigo, 'horario_muito_proximo');
  t.relogio.agora = new Date('2026-12-21T12:00:00Z');

  // Resultado: só a Líder, só depois do horário.
  assert.equal((await t.chamar('POST', `/api/desafios/${ok.json.desafio.id}/resultado`, { token: eq.token, corpo: { resultado: 'vitoria' } })).status, 403);
  assert.equal((await t.chamar('POST', `/api/desafios/${ok.json.desafio.id}/resultado`, { token: lider.token, corpo: { resultado: 'vitoria' } })).json.erro.codigo, 'desafio_no_futuro');
  assert.equal((await t.chamar('POST', `/api/desafios/${ok.json.desafio.id}/resultado`, { token: lider.token, corpo: { resultado: 'empate' } })).status, 400);
  t.relogio.agora = new Date(new Date(h1.inicio).getTime() + 3600000);
  const vit = await t.chamar('POST', `/api/desafios/${ok.json.desafio.id}/resultado`, { token: lider.token, corpo: { resultado: 'vitoria' } });
  assert.equal(vit.json.desafio.status, 'vitoria');
  assert.equal(vit.json.insignia_nova, true);
  assert.equal((await t.chamar('POST', `/api/desafios/${ok.json.desafio.id}/resultado`, { token: lider.token, corpo: { resultado: 'derrota' } })).status, 409, 'resultado não muda');
  assert.ok((await t.chamar('GET', '/api/me', { token: u.token })).json.usuario.insignia, 'insígnia no perfil');

  // Desconto na creche por ter a insígnia.
  const hoje = new Date(t.relogio.agora.getTime() - 3 * 3600000).toISOString().slice(0, 10);
  const longe = new Date(Date.parse(hoje) + 40 * 86400000).toISOString().slice(0, 10);
  const longe2 = new Date(Date.parse(hoje) + 43 * 86400000).toISOString().slice(0, 10);
  const comDesc = await t.chamar('POST', '/api/reservas', { token: u.token, corpo: { criatura_id: c2.id, entrada: longe, saida: longe2 } });
  assert.equal(comDesc.json.reserva.desconto_pct, 20);
  assert.equal(comDesc.json.reserva.valor_total, 96);
  const semDesc = await t.chamar('POST', '/api/creche/orcamento', { token: outro.token, corpo: { entrada: longe, saida: longe2 } });
  assert.equal(semDesc.json.orcamento.total, 120, 'quem não venceu paga cheio');

  // Cancelar libera o horário; segunda vitória não duplica insígnia.
  const novo = await t.chamar('POST', '/api/desafios', { token: outro.token, corpo: { criatura_id: ck.id, horario_id: h3.id } });
  assert.equal(novo.status, 201);
  assert.equal((await t.chamar('POST', `/api/desafios/${novo.json.desafio.id}/cancelar`, { token: outro.token })).json.desafio.status, 'cancelado');
  assert.equal((await t.chamar('POST', `/api/desafios/${novo.json.desafio.id}/cancelar`, { token: outro.token })).status, 409);
  t.relogio.agora = new Date('2026-12-21T12:00:00Z');
  assert.ok((await t.chamar('GET', '/api/desafios/horarios', { token: u.token })).json.horarios.some((h) => h.id === h3.id), 'horário liberado');
  assert.equal((await t.chamar('POST', `/api/desafios/${ok.json.desafio.id}/cancelar`, { token: u.token })).status, 409, 'concluído não se cancela');

  assert.equal((await t.chamar('GET', '/api/desafios?todos=1', { token: u.token })).status, 403);
  assert.ok((await t.chamar('GET', '/api/desafios?todos=1', { token: eq.token })).json.desafios.length >= 2);
  t.relogio.agora = new Date('2026-12-21T12:00:00Z');
});

test('ranking público e painel da equipe', async () => {
  t.config.vagasPorDia = 2;
  const r = await t.chamar('GET', '/api/ranking');
  assert.equal(r.status, 200);
  assert.ok(r.json.ranking.length >= 1);
  const topo = r.json.ranking[0];
  assert.equal(topo.nome, 'Joao');
  assert.equal(topo.posicao, 1);
  assert.equal(topo.vitorias, 1);
  assert.equal(topo.insignia, true);
  assert.equal(r.json.ranking.some((x) => x.email), false, 'não vaza e-mails');

  const u = await t.criarUsuario('Leo');
  const eq = await t.criarUsuario('Equipe4', 'equipe');
  assert.equal((await t.chamar('GET', '/api/painel/resumo', { token: u.token })).status, 403);
  const p = await t.chamar('GET', '/api/painel/resumo', { token: eq.token });
  assert.equal(p.status, 200);
  assert.equal(p.json.resumo.vitorias, 1);
  assert.equal(p.json.resumo.insignias, 1);
  assert.equal(p.json.resumo.vagas_por_dia, 2);
  assert.ok(p.json.resumo.receita_luas >= 120, 'soma só estadias finalizadas');
  assert.ok(p.json.resumo.reservas_pendentes >= 1);
});

test('Líder promove treinador a equipe', async () => {
  const lider = await t.criarUsuario('Selene2', 'lider');
  const u = await t.criarUsuario('Mara');
  assert.equal((await t.chamar('POST', '/api/lider/equipe', { token: u.token, corpo: { email: u.email } })).status, 403);
  const r = await t.chamar('POST', '/api/lider/equipe', { token: lider.token, corpo: { email: u.email } });
  assert.equal(r.json.usuario.papel, 'equipe');
  assert.equal((await t.chamar('GET', '/api/painel/resumo', { token: u.token })).status, 200);
  assert.equal((await t.chamar('POST', '/api/lider/equipe', { token: lider.token, corpo: { email: 'ninguem@x.com' } })).status, 404);
});
