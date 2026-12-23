/* Funções do servidor da ZART IA (Firebase, plano Blaze). As regras ficam em licencas.js. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const L = require('./licencas');

initializeApp();
const OPCOES = { region: 'southamerica-east1', enforceAppCheck: true, maxInstances: 5 };

const protegida = acao => onCall(OPCOES, async req => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Entre na sua conta primeiro.');
  try { return await acao(getFirestore(), req.auth.uid, req.data ?? {}); }
  catch (e) {
    if (e instanceof L.ErroLicenca) throw new HttpsError(e.codigo, e.message);
    console.error(e); throw new HttpsError('internal', 'Erro no servidor.');
  }
});

// Só usam os campos esperados: "plano", "admin" ou "validade" enviados pelo navegador são ignorados.
exports.ativarChave = protegida((db, uid, dados) => L.ativar(db, uid, dados.chave));
exports.meuPlano = protegida(async (db, uid) => L.planoAtual((await db.collection('usuarios').doc(uid).get()).data(), Date.now()));
exports.criarChaves = protegida(async (db, uid, dados) => ({ chaves: await L.criarChaves(db, uid, dados) }));
