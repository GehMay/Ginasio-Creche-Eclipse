import test from 'node:test';
import assert from 'node:assert/strict';
import { CICLO, TIPOS, derivarTipo, vantagem } from '../server/rules/tipos.js';
import {
  calcularValor, validarPeriodo, podeTransicionar, TRANSICOES, STATUS, niveisGanhos, noitesEntre, ehDataIso, podeFazerCheckin,
} from '../server/rules/creche.js';
import { gerarHorarios, validarAgendamento, diaLocal } from '../server/rules/desafios.js';
import { assinarToken, verificarToken, hashSenha, conferirSenha } from '../server/auth.js';

test('tipos: habitat tem prioridade e a cor é o plano B', () => {
  assert.equal(derivarTipo({ habitat: 'cave', cor: 'red' }), 'penumbra');
  assert.equal(derivarTipo({ habitat: 'rare', cor: 'green' }), 'lunar');
  assert.equal(derivarTipo({ habitat: null, cor: 'green' }), 'raiz');
  assert.equal(derivarTipo({ habitat: 'rough-terrain', cor: 'blue' }), 'cristal');
  assert.equal(derivarTipo({ habitat: 'sea', cor: 'red' }), 'mare');
  assert.equal(derivarTipo({ habitat: null, cor: 'inexistente' }), 'lunar');
});

test('tipos: os 7 tipos são alcançáveis por habitat e por cor', () => {
  const habitats = ['rare', 'cave', 'grassland', 'mountain', 'rough-terrain', 'forest', 'sea', 'waters-edge', 'urban'];
  const cores = ['white', 'yellow', 'black', 'purple', 'pink', 'gray', 'brown', 'green', 'blue', 'red'];
  assert.deepEqual(new Set(habitats.map((h) => derivarTipo({ habitat: h }))), new Set(CICLO));
  assert.deepEqual(new Set(cores.map((c) => derivarTipo({ cor: c }))), new Set(CICLO));
  for (const t of CICLO) assert.ok(TIPOS[t].nome && /^#[0-9A-F]{6}$/i.test(TIPOS[t].cor));
});

test('tipos: ciclo com 2 vantagens, 2 desvantagens e simetria', () => {
  for (const a of CICLO) {
    const rel = CICLO.map((b) => vantagem(a, b));
    assert.equal(rel.filter((x) => x === 'vantagem').length, 2, a);
    assert.equal(rel.filter((x) => x === 'desvantagem').length, 2, a);
    for (const b of CICLO) {
      if (vantagem(a, b) === 'vantagem') assert.equal(vantagem(b, a), 'desvantagem');
    }
    assert.equal(vantagem(a, a), 'neutra');
  }
  assert.equal(vantagem('lunar', 'penumbra'), 'vantagem');
  assert.equal(vantagem('engrenagem', 'lunar'), 'vantagem'); // o ciclo fecha
});

test('creche: cálculo de valor e descontos', () => {
  assert.deepEqual(calcularValor({ entrada: '2026-12-22', saida: '2026-12-25', temInsignia: false }), { noites: 3, bruto: 120, descontoPct: 0, total: 120 });
  assert.equal(calcularValor({ entrada: '2026-12-22', saida: '2026-12-25', temInsignia: true }).total, 96);       // 20%
  assert.equal(calcularValor({ entrada: '2026-12-22', saida: '2026-12-29', temInsignia: false }).descontoPct, 10); // 7 noites
  const mx = calcularValor({ entrada: '2026-12-22', saida: '2026-12-29', temInsignia: true });
  assert.equal(mx.descontoPct, 30);
  assert.equal(mx.total, 196); // 280 - 30%
  assert.equal(calcularValor({ entrada: '2026-12-22', saida: '2027-01-21', temInsignia: true }).descontoPct, 30); // teto
});

test('creche: validação de período', () => {
  const hoje = '2026-12-21';
  assert.equal(validarPeriodo('2026-12-22', '2026-12-24', hoje), null);
  assert.equal(validarPeriodo('2026-12-21', '2026-12-22', hoje), null); // hoje vale
  assert.equal(validarPeriodo('2026-12-20', '2026-12-22', hoje), 'entrada_no_passado');
  assert.equal(validarPeriodo('2026-12-24', '2026-12-24', hoje), 'saida_antes_da_entrada');
  assert.equal(validarPeriodo('2026-12-24', '2026-12-23', hoje), 'saida_antes_da_entrada');
  assert.equal(validarPeriodo('2026-12-22', '2027-02-01', hoje), 'estadia_longa_demais');
  assert.equal(validarPeriodo('2026-02-30', '2026-03-02', hoje), 'data_invalida');
  assert.equal(validarPeriodo('22/12/2026', '2026-12-24', hoje), 'data_invalida');
  assert.equal(validarPeriodo(undefined, undefined, hoje), 'data_invalida');
  assert.equal(ehDataIso('2028-02-29'), true);
  assert.equal(ehDataIso('2026-02-29'), false);
  assert.equal(noitesEntre('2026-12-31', '2027-01-02'), 2);
});

test('creche: transições de status', () => {
  assert.ok(podeTransicionar('pendente', 'aprovada'));
  assert.ok(podeTransicionar('aprovada', 'em_estadia'));
  assert.ok(podeTransicionar('em_estadia', 'finalizada'));
  assert.ok(!podeTransicionar('aprovada', 'finalizada'), 'só faz check-out quem fez check-in');
  assert.ok(!podeTransicionar('pendente', 'em_estadia'));
  assert.ok(!podeTransicionar('em_estadia', 'cancelada'));
  for (const s of ['recusada', 'cancelada', 'finalizada']) assert.deepEqual(TRANSICOES[s], [], `${s} é final`);
  assert.deepEqual(Object.keys(TRANSICOES).sort(), [...STATUS].sort());
});

test('creche: check-in e níveis', () => {
  assert.ok(!podeFazerCheckin('2026-12-25', '2026-12-24'));
  assert.ok(podeFazerCheckin('2026-12-25', '2026-12-25'));
  assert.equal(niveisGanhos('2026-12-22', '2026-12-26', '2026-12-26'), 4);
  assert.equal(niveisGanhos('2026-12-22', '2026-12-26', '2026-12-24'), 2, 'saiu antes: só as noites cumpridas');
  assert.equal(niveisGanhos('2026-12-22', '2026-12-26', '2027-01-10'), 4, 'ficou além do previsto: conta só o contratado');
  assert.equal(niveisGanhos('2026-12-22', '2026-12-22', '2026-12-22'), 0);
  assert.equal(niveisGanhos('2026-12-01', '2026-12-30', '2026-12-30'), 10, 'teto por estadia');
});

test('desafios: horários da Líder (ter–sáb, 14h–17h, fuso -03:00)', () => {
  const h = gerarHorarios('2026-12-21', 7); // segunda 21 → domingo 27
  assert.equal(h.length, 5 * 4);
  assert.equal(h[0], '2026-12-22T17:00:00.000Z'); // terça 14:00 local
  assert.ok(h.every((x) => diaLocal(x) >= '2026-12-22' && diaLocal(x) <= '2026-12-26'));
  assert.equal(new Set(h).size, h.length);
  assert.equal(diaLocal('2026-12-22T02:00:00.000Z'), '2026-12-21', 'madrugada UTC ainda é o dia anterior na vila');
});

test('desafios: validação do agendamento', () => {
  const agora = new Date('2026-12-21T12:00:00Z');
  const ok = { inicio: '2026-12-22T17:00:00.000Z', agora, criaturaHospedada: false, jaTemDesafio: false };
  assert.equal(validarAgendamento(ok), null);
  assert.equal(validarAgendamento({ ...ok, inicio: '2026-12-21T12:30:00.000Z' }), 'horario_muito_proximo');
  assert.equal(validarAgendamento({ ...ok, criaturaHospedada: true }), 'criatura_hospedada_nao_luta');
  assert.equal(validarAgendamento({ ...ok, jaTemDesafio: true }), 'ja_tem_desafio_agendado');
});

test('auth: senha com scrypt e token assinado', async () => {
  const h = await hashSenha('segredo-forte');
  assert.match(h, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
  assert.ok(await conferirSenha('segredo-forte', h));
  assert.ok(!(await conferirSenha('outra-senha', h)));
  assert.notEqual(await hashSenha('segredo-forte'), h, 'sal aleatório');

  const agora = new Date('2026-12-21T12:00:00Z');
  const t = assinarToken({ sub: 7 }, 'chave', 1, agora);
  assert.equal(verificarToken(t, 'chave', agora).sub, 7);
  assert.equal(verificarToken(t, 'outra-chave', agora), null);
  assert.equal(verificarToken(t, 'chave', new Date('2026-12-21T14:00:00Z')), null, 'expirado');
  const [corpo, sig] = t.split('.');
  const adulterado = Buffer.from(JSON.stringify({ sub: 1, exp: 9999999999 })).toString('base64url');
  assert.equal(verificarToken(`${adulterado}.${sig}`, 'chave', agora), null);
  assert.equal(verificarToken('lixo', 'chave', agora), null);
  assert.equal(verificarToken(undefined, 'chave', agora), null);
  assert.ok(corpo);
});
