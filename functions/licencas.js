/*
 * Regras dos planos e das chaves de ativação da ZART IA. Roda só no servidor.
 * O banco guarda o hash da chave, nunca a chave: nem lendo o banco dá para descobrir uma.
 */
const crypto = require('node:crypto');

const PLANOS = {
  gratis: { nome: 'Free', nivel: 0, precoMensal: 0 },
  pro: { nome: 'Pro', nivel: 1, precoMensal: 129.99 },
  ultra: { nome: 'Ultra', nivel: 2, precoMensal: 499.99 },
  criador: { nome: 'Criador', nivel: 3, precoMensal: 0 },
};
// Hash da chave do criador (125 bits aleatórios). Para trocar a chave, troque este valor.
const HASH_CRIADOR = 'bc0cfb2d86d4e6b819ba8e16afb07f0fc361579b0f20dc3d24f36881d43c4ccf';
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const PERIODOS = new Map([['mensal', 30], ['anual', 365]]);
const DIA = 86400000, HORA = 3600000, MAX_TENTATIVAS = 5;

class ErroLicenca extends Error {
  constructor(codigo, mensagem) { super(mensagem); this.codigo = codigo; }
}
const RECUSADA = () => new ErroLicenca('not-found', 'Chave inválida ou já usada.');
const resumo = chave => crypto.createHash('sha256').update(chave).digest('hex');

function gerarChave() {
  let s = '';
  for (const b of crypto.randomBytes(25)) s += ALFABETO[b & 31];
  return 'ZART-' + s.match(/.{5}/g).join('-');
}
/** Aceita minúsculas, espaços e O/I/L trocados; devolve null se não tem formato de chave. */
function normalizar(entrada) {
  if (typeof entrada !== 'string' || entrada.length > 60) return null;
  const s = entrada.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!s.startsWith('ZART') || s.length !== 29) return null;
  const corpo = s.slice(4).replace(/O/g, '0').replace(/[IL]/g, '1');
  return [...corpo].every(c => ALFABETO.includes(c)) ? 'ZART-' + corpo.match(/.{5}/g).join('-') : null;
}

/** Plano que vale agora. Vencido, desconhecido ou inexistente = grátis. */
function planoAtual(usuario, agora) {
  const p = usuario?.plano;
  if (p === 'criador') return { plano: 'criador', validade: null };
  if (Object.hasOwn(PLANOS, p || '') && usuario.validade > agora) return { plano: p, validade: usuario.validade };
  return { plano: 'gratis', validade: null };
}

async function contarTentativa(db, uid, agora) {
  const ref = db.collection('tentativas').doc(uid);
  await db.runTransaction(async t => {
    const d = (await t.get(ref)).data();
    const janela = d && agora - d.inicio < HORA ? d : { inicio: agora, total: 0 };
    if (janela.total >= MAX_TENTATIVAS) throw new ErroLicenca('resource-exhausted', 'Muitas tentativas. Tente de novo daqui a uma hora.');
    t.set(ref, { inicio: janela.inicio, total: janela.total + 1 });
  });
}

async function ativar(db, uid, entrada, agora = Date.now(), hashCriador = HASH_CRIADOR) {
  await contarTentativa(db, uid, agora);
  const chave = normalizar(entrada);
  if (!chave) throw RECUSADA();
  const id = resumo(chave), refChave = db.collection('chaves').doc(id), refUsuario = db.collection('usuarios').doc(uid);
  return db.runTransaction(async t => {
    const [docChave, docUsuario] = [await t.get(refChave), await t.get(refUsuario)];
    const licenca = docChave.data() || (id === hashCriador ? { plano: 'criador', dias: 0, usadaPor: null } : null);
    if (!licenca || licenca.cancelada || (licenca.usadaPor && licenca.usadaPor !== uid)) throw RECUSADA();
    const atual = planoAtual(docUsuario.data(), agora);
    if (licenca.usadaPor === uid) return atual; // repetir a mesma chave não soma tempo
    if (PLANOS[atual.plano].nivel > PLANOS[licenca.plano].nivel) throw new ErroLicenca('failed-precondition', 'Você já tem um plano maior ativo. Guarde a chave para usar depois.');
    const base = atual.plano === licenca.plano && atual.validade ? atual.validade : agora;
    const novo = { plano: licenca.plano, validade: licenca.plano === 'criador' ? null : base + licenca.dias * DIA };
    t.set(refChave, { ...licenca, usadaPor: uid, usadaEm: agora });
    t.set(refUsuario, novo);
    return novo;
  });
}

/** Só o criador gera chaves. A chave aparece uma única vez, na resposta. */
async function criarChaves(db, uid, { plano, periodo, quantidade } = {}, agora = Date.now()) {
  const quem = planoAtual((await db.collection('usuarios').doc(uid).get()).data(), agora);
  if (quem.plano !== 'criador') throw new ErroLicenca('permission-denied', 'Só o criador pode gerar chaves.');
  const dias = PERIODOS.get(periodo);
  if (!['pro', 'ultra'].includes(plano) || !dias || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 20) throw new ErroLicenca('invalid-argument', 'Pedido inválido.');
  const chaves = Array.from({ length: quantidade }, gerarChave);
  for (const c of chaves) await db.collection('chaves').doc(resumo(c)).set({ plano, dias, criadaEm: agora, usadaPor: null });
  return chaves;
}

module.exports = { PLANOS, HASH_CRIADOR, ErroLicenca, gerarChave, normalizar, resumo, planoAtual, ativar, criarChaves };
