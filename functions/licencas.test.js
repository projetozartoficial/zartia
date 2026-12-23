const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const L = require('./licencas');

// Banco de mentira com transações em fila, para testar sem tocar em dados reais.
function banco() {
  const dados = new Map(); let fila = Promise.resolve();
  const ref = id => ({ id, get: async () => ({ data: () => dados.get(id) && structuredClone(dados.get(id)) }), set: async v => { dados.set(id, structuredClone(v)); } });
  return { dados, collection: c => ({ doc: d => ref(c + '/' + d) }),
    runTransaction: f => (fila = fila.catch(() => {}).then(async () => {
      const escritas = []; const r = await f({ get: x => x.get(), set: (x, v) => { escritas.push([x, v]); } });
      for (const [x, v] of escritas) await x.set(v); return r; })) };
}
const T = 1.8e12, DIA = 86400000, minha = L.gerarChave(), HC = L.resumo(minha);
async function comDono() { const db = banco(); await L.ativar(db, 'dono', minha, T, HC); return db; }

test('chave do criador: vitalícia e só na primeira conta', async () => {
  const db = await comDono();
  assert.equal(L.planoAtual(db.dados.get('usuarios/dono'), T + 9999 * DIA).plano, 'criador');
  await assert.rejects(L.ativar(db, 'intruso', minha, T, HC), /inválida ou já usada/);
});
test('chave vendida: libera, vence e soma só com chave nova', async () => {
  const db = await comDono();
  const [a, b] = await L.criarChaves(db, 'dono', { plano: 'pro', periodo: 'mensal', quantidade: 2 }, T);
  assert.equal((await L.ativar(db, 'ana', ' ' + a.toLowerCase() + ' ', T)).validade, T + 30 * DIA);
  assert.equal((await L.ativar(db, 'ana', a, T + DIA)).validade, T + 30 * DIA);
  assert.equal((await L.ativar(db, 'ana', b, T + 2 * DIA)).validade, T + 60 * DIA);
  assert.equal(L.planoAtual(db.dados.get('usuarios/ana'), T + 61 * DIA).plano, 'gratis');
});
test('duas pessoas usando a mesma chave ao mesmo tempo: só uma ganha', async () => {
  const db = await comDono(); const [k] = await L.criarChaves(db, 'dono', { plano: 'ultra', periodo: 'anual', quantidade: 1 }, T);
  const r = await Promise.allSettled(['a', 'b', 'c'].map(u => L.ativar(db, u, k, T)));
  assert.equal(r.filter(x => x.status === 'fulfilled').length, 1);
});
test('adivinhar chaves trava depois de 5 tentativas', async () => {
  const db = await comDono();
  for (let i = 0; i < 5; i++) await assert.rejects(L.ativar(db, 'x', L.gerarChave(), T), /inválida/);
  await assert.rejects(L.ativar(db, 'x', L.gerarChave(), T), /Muitas tentativas/);
  await assert.rejects(L.ativar(db, 'x', L.gerarChave(), T + 3600001), /inválida/);
});
test('quem não é criador não gera chave, e pedidos absurdos são recusados', async () => {
  const db = await comDono();
  await assert.rejects(L.criarChaves(db, 'ana', { plano: 'pro', periodo: 'mensal', quantidade: 1 }, T), /Só o criador/);
  for (const p of [{ plano: 'criador' }, { quantidade: -1 }, { quantidade: 9999 }, { quantidade: 1.5 }, { periodo: 'eterno' }, { periodo: '__proto__' }])
    await assert.rejects(L.criarChaves(db, 'dono', { plano: 'pro', periodo: 'mensal', quantidade: 1, ...p }, T), /inválido/);
});
test('entradas estranhas não passam e o plano maior não é rebaixado', async () => {
  const db = await comDono();
  for (const [i, e] of [null, {}, [], 5, '', 'ZART', '../usuarios/dono', 'x'.repeat(9999)].entries()) await assert.rejects(L.ativar(db, 'u' + i, e, T), /inválida/);
  const [pro] = await L.criarChaves(db, 'dono', { plano: 'pro', periodo: 'mensal', quantidade: 1 }, T);
  await assert.rejects(L.ativar(db, 'dono', pro, T), /plano maior/);
  assert.equal(L.planoAtual({ plano: 'constructor', validade: Infinity }, T).plano, 'gratis');
});
test('o banco nunca guarda a chave escrita', async () => {
  const db = await comDono(); const [k] = await L.criarChaves(db, 'dono', { plano: 'pro', periodo: 'mensal', quantidade: 1 }, T);
  const tudo = JSON.stringify([...db.dados]); assert.ok(!tudo.includes(k) && !tudo.includes(minha));
});
test('as funções do servidor carregam', () => assert.deepEqual(Object.keys(require('./index')).sort(), ['ativarChave', 'criarChaves', 'meuPlano']));
