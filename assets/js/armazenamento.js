/*
 * Guarda as conversas SÓ no navegador da pessoa (IndexedDB) e SÓ se ela aceitar
 * no aviso de cookies. Sem permissão, tudo fica na memória até fechar a aba.
 */
const BANCO = 'zart-ia', LOJA = 'conversas';
let memoria = new Map();
let bancoAberto = null;

const permitido = () => window.zartConsent.preferencias();

function abrir() {
  return bancoAberto ??= new Promise((ok, erro) => {
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { bancoAberto = null; erro(r.error); };
  });
}
async function operar(modo, acao) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const t = db.transaction(LOJA, modo);
    const r = acao(t.objectStore(LOJA));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => erro(t.error);
  });
}

export async function carregar() {
  if (permitido()) {
    try { for (const c of await operar('readonly', l => l.getAll())) memoria.set(c.id, c); } catch { /* segue só na memória */ }
  }
  return listar();
}
export const listar = () => [...memoria.values()].sort((a, b) => b.atualizada - a.atualizada);

/** Devolve false se o navegador não deixou gravar (ex.: sem espaço). */
export async function salvar(conversa) {
  memoria.set(conversa.id, conversa);
  if (!permitido()) return true;
  try { await operar('readwrite', l => l.put(conversa)); return true; } catch { return false; }
}
export async function apagar(id) {
  memoria.delete(id);
  try { await operar('readwrite', l => l.delete(id)); } catch { /* nada gravado */ }
}
export async function apagarTudo() {
  memoria = new Map();
  await limparDisco();
}
export async function limparDisco() {
  try { await operar('readwrite', l => l.clear()); } catch { /* nada gravado */ }
}
export async function gravarTudo() {
  for (const c of memoria.values()) await salvar(c);
}
