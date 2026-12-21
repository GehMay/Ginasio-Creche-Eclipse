import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from './helpers.js';
import { classificar, energiaAtual, chanceCaptura, ENERGIA_MAX, ENERGIA_REGEN_MS } from '../server/rules/captura.js';
import { desbloqueado, montarLendas } from '../server/rules/lendas.js';
import { nomeOriginal } from '../server/rules/nomes.js';

test('regras: raridade vem da PokeAPI e os divinos são uma lista própria', () => {
  assert.equal(classificar({ id: 25, capture_rate: 190 }), 'comum');
  assert.equal(classificar({ id: 4, capture_rate: 45 }), 'raro');
  assert.equal(classificar({ id: 150, is_legendary: true, capture_rate: 3 }), 'lendario');
  assert.equal(classificar({ id: 151, is_mythical: true, capture_rate: 45 }), 'mitico');
  assert.equal(classificar({ id: 493, is_legendary: true }), 'divino');
});

test('regras: energia regenera 1 ponto a cada 5 minutos e respeita o teto', () => {
  const t0 = new Date('2026-12-21T12:00:00Z');
  assert.equal(energiaAtual({ energia: 0, atualizada_em: t0 }, new Date(t0.getTime() + ENERGIA_REGEN_MS * 2.5)).energia, 2);
  assert.equal(energiaAtual({ energia: 7, atualizada_em: t0 }, new Date(t0.getTime() + ENERGIA_REGEN_MS * 50)).energia, ENERGIA_MAX);
  assert.equal(energiaAtual({ energia: ENERGIA_MAX, atualizada_em: t0 }, t0).proxima_em, null);
  const e = energiaAtual({ energia: 3, atualizada_em: t0 }, new Date(t0.getTime() + ENERGIA_REGEN_MS * 0.5));
  assert.equal(new Date(e.proxima_em).getTime() - t0.getTime(), ENERGIA_REGEN_MS);
});

test('regras: precisão aumenta a chance, mas nunca passa da base; especiais não se capturam', () => {
  assert.ok(chanceCaptura('comum', 1) <= 0.85 && chanceCaptura('comum', 0) > 0);
  assert.ok(chanceCaptura('comum', 0.9) > chanceCaptura('comum', 0.1));
  assert.ok(chanceCaptura('raro', 1) < chanceCaptura('comum', 1));
  for (const r of ['mitico', 'lendario', 'divino']) assert.equal(chanceCaptura(r, 1), 0);
  assert.equal(chanceCaptura('comum', NaN), chanceCaptura('comum', 0));
});

test('regras: capítulos só abrem com a condição e o texto trancado não é exposto', () => {
  const p = { capturados: 0, tipos: [], insignia: false, estadias: 0, especial: false };
  assert.equal(desbloqueado({ capturados: 3 }, p), false);
  assert.equal(desbloqueado({ tipo: 'lunar' }, { ...p, tipos: ['lunar'] }), true);
  const l = montarLendas(p);
  assert.equal(l.capitulos[0].desbloqueado, true);
  const trancado = l.capitulos.find((c) => !c.desbloqueado);
  assert.equal(trancado.titulo, '???');
  assert.equal(trancado.texto, undefined);
  assert.ok(trancado.dica);
});

test('regras: nomes originais são únicos', () => {
  assert.equal(new Set(Array.from({ length: 1025 }, (_, i) => nomeOriginal(i + 1))).size, 1025);
});

let t;
before(async () => { t = await iniciar(); });
after(async () => { await t.encerrar(); });

test('captura: só entra no time quem já capturou, uma cópia por captura', async () => {
  const u = await t.criarUsuario('Cap');
  const sem = await t.chamar('POST', '/api/time', { token: u.token, corpo: { especie_id: 1 } });
  assert.equal(sem.status, 403); assert.equal(sem.json.erro.codigo, 'nao_capturado');
  await t.capturar(u, 1);
  assert.equal((await t.chamar('POST', '/api/time', { token: u.token, corpo: { especie_id: 1 } })).status, 201);
  const dup = await t.chamar('POST', '/api/time', { token: u.token, corpo: { especie_id: 1 } });
  assert.equal(dup.status, 409); assert.equal(dup.json.erro.codigo, 'sem_copias');
  await t.capturar(u, 1);
  assert.equal((await t.chamar('POST', '/api/time', { token: u.token, corpo: { especie_id: 1 } })).status, 201, 'a segunda captura libera outra cópia');
  const d = await t.chamar('GET', '/api/time/disponiveis', { token: u.token });
  assert.equal(d.json.disponiveis[0].livres, 0);
});

test('captura: encontro sorteia só espécies selvagens, gasta energia e captura com sorte alta', async () => {
  const u = await t.criarUsuario('Cacador');
  t.sorte.valor = null;
  const antes = (await t.chamar('GET', '/api/captura', { token: u.token })).json;
  assert.equal(antes.energia, ENERGIA_MAX); assert.equal(antes.encontro, null);
  const e = await t.chamar('POST', '/api/captura/encontro', { token: u.token });
  assert.equal(e.status, 200);
  assert.notEqual(e.json.encontro.especie.id, 5, 'a espécie lendária (5) nunca aparece no mato');
  assert.equal(e.json.energia, ENERGIA_MAX - 1);
  const de_novo = await t.chamar('POST', '/api/captura/encontro', { token: u.token });
  assert.equal(de_novo.json.encontro.id, e.json.encontro.id, 'enquanto há encontro aberto, não gasta energia');
  assert.equal((await t.chamar('GET', '/api/captura', { token: u.token })).json.energia, ENERGIA_MAX - 1);

  assert.equal((await t.chamar('POST', `/api/captura/encontro/${e.json.encontro.id}/orbe`, { token: u.token, corpo: { precisao: 5 } })).status, 400);
  t.sorte.valor = 0.99; // falha
  const f = await t.chamar('POST', `/api/captura/encontro/${e.json.encontro.id}/orbe`, { token: u.token, corpo: { precisao: 1 } });
  assert.equal(f.json.resultado, 'escapou'); assert.equal(f.json.tentativas, 2);
  t.sorte.valor = 0.01; // acerta
  const ok = await t.chamar('POST', `/api/captura/encontro/${e.json.encontro.id}/orbe`, { token: u.token, corpo: { precisao: 1 } });
  assert.equal(ok.json.resultado, 'capturado');
  assert.equal((await t.chamar('POST', `/api/captura/encontro/${e.json.encontro.id}/orbe`, { token: u.token, corpo: { precisao: 1 } })).status, 409, 'encontro encerrado');
  const dx = (await t.chamar('GET', '/api/lumidex', { token: u.token })).json;
  assert.equal(dx.capturados, 1);
  t.sorte.valor = null;
});

test('captura: sem energia não há encontro, e a energia volta com o tempo', async () => {
  const u = await t.criarUsuario('Cansada');
  t.sorte.valor = 0.99;
  for (let i = 0; i < ENERGIA_MAX; i++) {
    const e = await t.chamar('POST', '/api/captura/encontro', { token: u.token });
    assert.equal(e.status, 200);
    await t.chamar('POST', `/api/captura/encontro/${e.json.encontro.id}/fugir`, { token: u.token });
  }
  const sem = await t.chamar('POST', '/api/captura/encontro', { token: u.token });
  assert.equal(sem.status, 409); assert.equal(sem.json.erro.codigo, 'sem_energia');
  t.relogio.agora = new Date(t.relogio.agora.getTime() + ENERGIA_REGEN_MS * 2);
  assert.equal((await t.chamar('GET', '/api/captura', { token: u.token })).json.energia, 2);
  t.sorte.valor = null;
});

test('captura: três tentativas erradas e o lumi foge', async () => {
  const u = await t.criarUsuario('Azarada');
  t.sorte.valor = 0.999;
  const e = await t.chamar('POST', '/api/captura/encontro', { token: u.token });
  let r;
  for (let i = 0; i < 3; i++) r = await t.chamar('POST', `/api/captura/encontro/${e.json.encontro.id}/orbe`, { token: u.token, corpo: { precisao: 0.5 } });
  assert.equal(r.json.resultado, 'fugiu');
  t.sorte.valor = null;
});

test('Lumidex: espécie não vista não revela nome nem tipo', async () => {
  const u = await t.criarUsuario('Curiosa');
  await t.capturar(u, 2);
  const dx = (await t.chamar('GET', '/api/lumidex', { token: u.token })).json;
  const visto = dx.itens.find((x) => x.id === 2);
  const oculto = dx.itens.find((x) => x.id === 3);
  assert.equal(visto.estado, 'capturado'); assert.ok(visto.nome);
  assert.equal(oculto.estado, 'nao_visto'); assert.deepEqual(Object.keys(oculto).sort(), ['estado', 'id']);
});

test('Líder: só ela concede míticos, lendários e divinos, e fica registrado', async () => {
  const lider = await t.criarUsuario('Selene', 'lider');
  const eq = await t.criarUsuario('Bento', 'equipe');
  const tr = await t.criarUsuario('Premiada');
  const corpo = { usuario_id: tr.id, especie_id: 5, motivo: 'Resolveu o enigma da torre' };
  assert.equal((await t.chamar('POST', '/api/lider/conceder', { token: tr.token, corpo })).status, 403);
  assert.equal((await t.chamar('POST', '/api/lider/conceder', { token: eq.token, corpo })).status, 403);
  assert.equal((await t.chamar('POST', '/api/lider/conceder', { token: lider.token, corpo: { ...corpo, motivo: '' } })).status, 400);
  const ok = await t.chamar('POST', '/api/lider/conceder', { token: lider.token, corpo });
  assert.equal(ok.status, 201); assert.equal(ok.json.concedido.especie.raridade, 'lendario');
  assert.equal((await t.chamar('POST', '/api/time', { token: tr.token, corpo: { especie_id: 5 } })).status, 201, 'agora pode escalar');
  const reg = (await t.chamar('GET', '/api/lider/concessoes', { token: lider.token })).json.concessoes;
  assert.equal(reg[0].motivo, 'Resolveu o enigma da torre');
  const l = (await t.chamar('GET', '/api/lendas', { token: tr.token })).json;
  assert.equal(l.capitulos.find((c) => c.id === 'sem-nome').desbloqueado, true, 'capítulo dos especiais abre com a concessão');
});

test('Lendas: capítulos abrem conforme o progresso', async () => {
  const u = await t.criarUsuario('Leitora');
  let l = (await t.chamar('GET', '/api/lendas', { token: u.token })).json;
  assert.equal(l.capitulos[0].desbloqueado, true);
  assert.equal(l.capitulos.find((c) => c.id === 'registro-da-vila').desbloqueado, false);
  await t.capturar(u, 3);
  l = (await t.chamar('GET', '/api/lendas', { token: u.token })).json;
  assert.equal(l.capitulos.find((c) => c.id === 'registro-da-vila').desbloqueado, true);
  assert.equal(l.capitulos.find((c) => c.id === 'fragmento-mare').desbloqueado, true, 'espécie 3 é do tipo Maré');
  assert.equal(l.capitulos.find((c) => c.id === 'eclipse-total').texto, undefined);
});
