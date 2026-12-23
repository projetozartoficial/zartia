/* Tela da ZART IA: liga os botões, mostra as mensagens e chama a IA. */
import { CONFIG } from './config.js';
import { configurada, conversar, ligar, montarHistorico, traduzirErro } from './ia.js';
import { desenhar, novaSemente, separar } from './desenho.js';
import { el, formatar } from './texto.js';
import { MATERIAS } from './estudos.js';
import * as arquivo from './armazenamento.js';

const $ = id => document.getElementById(id);
const CHAVE_ENTRADA = 'zart-ia-entrada';
let entrou = false;     // aceitou os termos e confirmou 18 anos
let atual = null;       // conversa aberta
let anexo = null;       // imagem que vai com a próxima mensagem
let documento = null;   // { nome, arquivo } que vai com a próxima mensagem
let controle = null;    // AbortController do pedido em andamento
const enderecos = new Map(); // Blob -> URL temporária

const avisar = t => { $('aviso').textContent = t; };
function endereco(blob) {
  if (!enderecos.has(blob)) enderecos.set(blob, URL.createObjectURL(blob));
  return enderecos.get(blob);
}
const fonte = m => (m.imagem ? endereco(m.imagem) : m.imagemUrl);

const mostrarInicio = sim => {
  $('vazio').hidden = $('ideias').hidden = !sim;
  document.querySelector('main').classList.toggle('inicio', sim);
};

/* ---------- tema ---------- */
const CHAVE_TEMA = 'zart-ia-tema';
function usarTema(claro) {
  document.documentElement.dataset.tema = claro ? 'claro' : 'escuro';
  $('tema').setAttribute('aria-label', claro ? 'Usar tema escuro' : 'Usar tema claro');
}
/** Só lembra o tema entre visitas se a pessoa aceitou guardar preferências. */
function lembrarTema() {
  try {
    if (window.zartConsent.preferencias()) localStorage.setItem(CHAVE_TEMA, document.documentElement.dataset.tema);
    else localStorage.removeItem(CHAVE_TEMA);
  } catch { /* sem armazenamento */ }
}

/* ---------- o que a IA lembra da pessoa ---------- */
const CHAVE_SOBRE = 'zart-ia-sobre';
let sobreVoce = '';
function guardarSobre() {
  try {
    if (sobreVoce && window.zartConsent.preferencias()) localStorage.setItem(CHAVE_SOBRE, sobreVoce);
    else localStorage.removeItem(CHAVE_SOBRE);
  } catch { /* fica só na memória */ }
}

/* ---------- conversas ---------- */
const novaConversa = () => ({ id: crypto.randomUUID(), titulo: 'Nova conversa', atualizada: Date.now(), mensagens: [] });

async function guardar(conversa) {
  conversa.atualizada = Date.now();
  if (!await arquivo.salvar(conversa)) avisar('Não consegui salvar esta conversa no navegador. Pode faltar espaço.');
  mostrarLista();
}
function mostrarLista() {
  const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const busca = semAcento($('busca').value.trim()), todas = arquivo.listar();
  const conversas = busca ? todas.filter(c => semAcento(c.titulo + ' ' + c.mensagens.map(m => m.texto).join(' ')).includes(busca)) : todas;
  $('busca').hidden = todas.length < 2 && !busca;
  $('lista').replaceChildren(...(conversas.length ? conversas.map(c => {
    const li = el('li', { class: c.id === atual.id ? 'atual' : '' },
      el('button', { type: 'button', class: 'abrir', 'aria-current': c.id === atual.id ? 'true' : null, onclick: () => abrir(c) }, c.titulo),
      el('button', { type: 'button', class: 'icone', 'aria-label': `Apagar conversa ${c.titulo}`, onclick: () => apagar(c) }));
    li.lastChild.append(icone('M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'));
    return li;
  }) : [el('li', { class: 'nada' }, busca ? 'Nada encontrado.' : 'Nenhuma conversa ainda.')]));
}
/** Coroa que se desenha enquanto a resposta não chega. */
function coroa() {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 370 320'); s.setAttribute('aria-hidden', 'true');
  s.append(document.getElementById('d-coroa').querySelector('.traco').cloneNode()); return s;
}
/** Símbolos dos modelos, feitos só de círculos, retas e triângulos num grid de 24. */
const PECAS = {
  rei: 'M5 19h14M5 15.500L3.500 8l4.800 3L12 5l3.700 6 4.800-3L19 15.500z',
  cavaleiro: 'M6 19h13M8 16c0-3.500 3.500-4 3.500-6.500L7.500 11.500 5 9l5-4 .5-2.500L13 4.500c4 1 5.500 5 4 11.500z',
  artista: 'M4 20l1.200-4.800L16 4.400a1.700 1.700 0 0 1 2.400 0l1.200 1.200a1.700 1.700 0 0 1 0 2.400L8.800 18.800zM14 6.500l3.500 3.500M14 20h6',
};
function marcarPeca() { document.querySelectorAll('#pecas input').forEach(i => { i.checked = i.value === $('modelo').value; }); }
function icone(caminho) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', caminho);
  s.append(p); return s;
}
function abrir(conversa) {
  controle?.abort(); pararVoz();
  atual = conversa;
  avisar('');
  $('mensagens').replaceChildren(...conversa.mensagens.map(m => montarMensagem(m)));
  mostrarInicio(!conversa.mensagens.length);
  $('titulo').textContent = conversa.mensagens.length ? conversa.titulo : 'ZART IA';
  $('materia').value = conversa.materia || '';
  $('modelo').value = Object.hasOwn(CONFIG.modelos, conversa.modelo || '') ? conversa.modelo : CONFIG.modeloPadrao;
  marcarPeca();
  mostrarLista(); fecharMenu(); irParaFim();
}
async function apagar(conversa) {
  if (!confirm(`Apagar a conversa "${conversa.titulo}"? Não dá para desfazer.`)) return;
  if (conversa.id === atual.id) controle?.abort();
  await arquivo.apagar(conversa.id);
  if (conversa.id === atual.id) abrir(novaConversa()); else mostrarLista();
}

/* ---------- mensagens ---------- */
const irParaFim = () => { $('rolagem').scrollTop = $('rolagem').scrollHeight; };
const pertoDoFim = () => { const r = $('rolagem'); return r.scrollHeight - r.scrollTop - r.clientHeight < 140; };

function montarMensagem(m) {
  if (m.autor === 'pessoa') {
    const li = el('li', { class: 'pessoa' }, el('span', { class: 'sr' }, 'Você: '));
    if (m.anexo) li.append(el('img', { src: endereco(m.anexo), alt: 'Imagem que você enviou' }));
    if (m.documento) li.append(el('span', { class: 'documento' }, m.documento.nome));
    li.append(m.texto);
    return li;
  }
  const li = el('li', { class: 'ia' });
  desenharMensagem(li, m);
  return li;
}
function desenharMensagem(li, m) {
  const partes = [el('span', { class: 'sr' }, 'ZART IA: ')];
  const { visivel } = separar(m.texto || '');
  if (visivel) { const corpo = el('div', { class: 'corpo' }); corpo.append(formatar(visivel)); partes.push(corpo); }
  else if (!m.pedido && !m.erro) {
    const p = el('p', { class: 'pensando' }, m.parada ? 'Resposta parada.' : 'Pensando…');
    if (!m.parada) p.prepend(coroa());
    partes.push(p);
  }
  if (m.erro) partes.push(el('p', { class: 'erro', role: 'alert' }, m.erro));
  if (m.pedido) partes.push(quadro(li, m));
  if (visivel && m.pronta) partes.push(acoesDaResposta(visivel, m));
  li.replaceChildren(...partes);
}
let botaoFalando = null;
function pararVoz() {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  if (botaoFalando) { botaoFalando.textContent = 'Ouvir'; botaoFalando = null; }
}
function acoesDaResposta(texto, m) {
  const limpo = texto.replace(/```[\s\S]*?(```|$)/g, ' (código na tela) ').replace(/[*_`#|]/g, ' ');
  const copiar = el('button', { type: 'button', class: 'mini' }, 'Copiar');
  copiar.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(texto); copiar.textContent = 'Copiado'; } catch { copiar.textContent = 'Não deu pra copiar'; }
    setTimeout(() => { copiar.textContent = 'Copiar'; }, 1800);
  });
  const caixa = el('div', { class: 'botoes' }, copiar,
    el('button', { type: 'button', class: 'mini', onclick: () => exportar('word') }, 'Word'),
    el('button', { type: 'button', class: 'mini', onclick: () => exportar('pdf') }, 'PDF'));
  async function exportar(tipo) {
    const titulo = /^#{1,6}\s+(.+)/m.exec(texto)?.[1].replace(/[*_`]/g, '') || atual.titulo;
    try {
      const a = await import('./arquivos.js');
      if (tipo === 'pdf') a.criarPdf(titulo, texto); else a.salvarArquivo(a.nomeDeArquivo(titulo) + '.docx', await a.criarWord(texto));
    } catch { avisar('Não consegui criar o arquivo. Tenta de novo.'); }
  }
  if ('speechSynthesis' in window) {
    const ouvir = el('button', { type: 'button', class: 'mini' }, 'Ouvir');
    ouvir.addEventListener('click', () => {
      const eraEste = botaoFalando === ouvir;
      pararVoz();
      if (eraEste) return;
      const fala = new SpeechSynthesisUtterance(limpo);
      fala.lang = 'pt-BR';
      const voz = speechSynthesis.getVoices().find(v => /^pt[-_]BR/i.test(v.lang) && v.localService);
      if (voz) fala.voice = voz;
      fala.onend = fala.onerror = () => { if (botaoFalando === ouvir) { ouvir.textContent = 'Ouvir'; botaoFalando = null; } };
      botaoFalando = ouvir; ouvir.textContent = 'Parar voz';
      speechSynthesis.speak(fala);
    });
    caixa.append(ouvir);
  }
  return caixa;
}
function quadro(li, m) {
  const caixa = el('div', { class: `quadro ${m.pedido.formato}` });
  const src = fonte(m);
  if (src) {
    const img = el('img', { src, alt: `Desenho feito por IA. Descrição usada: ${m.pedido.descricao}` });
    img.addEventListener('error', () => img.replaceWith(el('p', { class: 'espera' }, 'Este desenho não está mais disponível.')), { once: true });
    caixa.append(img, el('div', { class: 'botoes' },
      el('button', { type: 'button', class: 'mini', onclick: () => baixar(m) }, 'Baixar'),
      el('button', { type: 'button', class: 'mini', onclick: () => refazer(li, m) }, 'Outra versão'),
      el('button', { type: 'button', class: 'mini', onclick: () => { $('texto').value = 'Muda o desenho: '; $('texto').focus(); } }, 'Mudar algo')));
  } else if (m.erro || m.parada) {
    caixa.append(el('div', { class: 'botoes' }, el('button', { type: 'button', class: 'mini', onclick: () => refazer(li, m) }, 'Tentar o desenho de novo')));
  } else caixa.append(el('p', { class: 'espera' }, 'Preparando o desenho…'));
  return caixa;
}
async function baixar(m) {
  if (!m.imagem) { window.open(m.imagemUrl, '_blank', 'noopener'); return; }
  const tipo = { 'image/png': 'png', 'image/webp': 'webp' }[m.imagem.type] || 'jpg';
  el('a', { href: fonte(m), download: `zart-ia-${m.pedido.semente}.${tipo}` }).click();
}

/* ---------- conversa com a IA ---------- */
function ocupado(sim) {
  $('enviar').hidden = sim; $('parar').hidden = !sim;
  if (!sim) controle = null;
}
function ultimaImagem(mensagens) {
  for (const m of [...mensagens].reverse()) if (m.imagem || m.anexo) return m.imagem || m.anexo;
  return null;
}
async function gerarImagem(li, m, conversa) {
  const sinal = controle.signal;
  delete m.erro; delete m.parada; delete m.imagem; delete m.imagemUrl;
  const seguir = pertoDoFim();
  desenharMensagem(li, m);
  if (seguir) irParaFim();
  try {
    const antes = conversa.mensagens.slice(0, conversa.mensagens.indexOf(m));
    const r = await desenhar(m.pedido, {
      parar: sinal, base: ultimaImagem(antes),
      avisar: t => { const e = li.querySelector('.espera'); if (e && e.textContent !== t) e.textContent = t; },
    });
    if (sinal.aborted) m.parada = true;
    else if (r.blob) m.imagem = r.blob; else m.imagemUrl = r.url;
  } catch (e) {
    if (e.name === 'AbortError') m.parada = true; else m.erro = traduzirErro(e).message;
  }
  const fim = pertoDoFim();
  desenharMensagem(li, m);
  if (fim) { irParaFim(); li.querySelector('.quadro img')?.addEventListener('load', irParaFim, { once: true }); }
}
async function refazer(li, m) {
  if (controle) return avisar('Espera terminar o pedido atual ou clica em Parar.');
  const conversa = atual;
  controle = new AbortController(); const meu = controle; ocupado(true); avisar('');
  m.pedido = { ...m.pedido, semente: novaSemente() };
  await gerarImagem(li, m, conversa);
  if (controle === meu) ocupado(false);
  await guardar(conversa);
}
async function enviar(texto) {
  if (controle) return;
  await anexando; // se o arquivo ainda está abrindo, espera ele
  texto = texto.trim();
  if (!entrou || controle || (!texto && !anexo && !documento)) return;
  if (!configurada()) return avisar('A ZART IA ainda não foi ligada: falta conectar o Firebase no arquivo config.js.');
  avisar('');
  const conversa = atual;
  const querDesenho = $('modoDesenho').getAttribute('aria-pressed') === 'true';
  const pergunta = { autor: 'pessoa', texto: texto || (documento ? 'Resume este documento.' : 'O que tem nesta imagem?'), anexo, documento };
  const resposta = { autor: 'ia', texto: '' };
  if (!conversa.mensagens.length) conversa.titulo = pergunta.texto.replace(/\s+/g, ' ').slice(0, 48);
  controle = new AbortController(); const meu = controle; ocupado(true);
  const anteriores = [...conversa.mensagens];
  conversa.mensagens.push(pergunta, resposta);
  const li = montarMensagem(resposta);
  $('mensagens').append(montarMensagem(pergunta), li);
  mostrarInicio(false); $('titulo').textContent = conversa.titulo;
  $('texto').value = ''; ajustarAltura(); tirarAnexo(); marcarDesenho(false); irParaFim();

  try {
    resposta.texto = await conversar({
      historico: await montarHistorico(anteriores),
      texto: pergunta.texto + (querDesenho ? '\n\n(A pessoa ligou o botão Desenhar: responda com um [[DESENHO|...]].)' : ''),
      anexo: pergunta.anexo, documento: pergunta.documento, materia: conversa.materia, sobre: sobreVoce, modelo: conversa.modelo, parar: meu.signal,
      aoReceber: t => {
        if (meu.signal.aborted) return;
        resposta.texto = t;
        const fim = pertoDoFim(); desenharMensagem(li, resposta); if (fim) irParaFim();
      },
    });
    if (meu.signal.aborted) resposta.parada = true;
    resposta.pronta = true;
    const { pedido } = separar(resposta.texto);
    if (pedido && !meu.signal.aborted) { resposta.pedido = pedido; await gerarImagem(li, resposta, conversa); }
    else desenharMensagem(li, resposta);
  } catch (e) {
    if (meu.signal.aborted) resposta.parada = true; else resposta.erro = traduzirErro(e).message;
    desenharMensagem(li, resposta);
  }
  if (controle === meu) ocupado(false);
  if (arquivo.listar().some(c => c.id === conversa.id) || conversa.id === atual.id) await guardar(conversa);
}

/* ---------- campo de texto e imagem ---------- */
function ajustarAltura() { const t = $('texto'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function marcarDesenho(sim) {
  $('modoDesenho').setAttribute('aria-pressed', String(sim));
  $('texto').placeholder = sim ? 'Descreva o desenho' : 'Escreva sua mensagem';
}
function tirarAnexo() { anexo = null; documento = null; $('previa').hidden = true; $('arquivo').value = ''; }
/** Redesenha a foto menor: gasta menos dados e tira localização e outros metadados. */
const LIMITE_DOCUMENTO = 12e6;
const ehTexto = f => /\.(txt|md|csv|py|js|html|css|json)$/i.test(f.name) || f.type === 'text/plain';
function mostrarPrevia(imagem) {
  $('previaImg').hidden = !imagem; $('previaNome').hidden = Boolean(imagem);
  if (imagem) $('previaImg').src = endereco(imagem); else $('previaNome').textContent = documento.nome;
  $('previa').hidden = false; avisar(''); $('texto').focus();
}
async function anexarDocumento(f) {
  if (f.size > LIMITE_DOCUMENTO) return avisar('Esse arquivo passa de 12 MB. Tenta um menor ou só as páginas que importam.');
  if (!f.size) return avisar('Esse arquivo está vazio.');
  const pdf = !ehTexto(f);
  if (pdf && !(await f.slice(0, 1024).text()).includes('%PDF-')) return avisar('Esse arquivo não parece ser um PDF de verdade.');
  tirarAnexo();
  documento = { nome: f.name.slice(0, 120), arquivo: new Blob([await f.arrayBuffer()], { type: pdf ? 'application/pdf' : 'text/plain' }) };
  mostrarPrevia(null);
}
let anexando = Promise.resolve();
const anexar = f => (anexando = abrirArquivo(f));
async function abrirArquivo(f) {
  if (!f) return;
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name) || ehTexto(f)) return anexarDocumento(f);
  if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 20e6) return avisar('Use PDF, texto ou uma imagem PNG, JPG ou WEBP.');
  try {
    const foto = await createImageBitmap(f);
    const escala = Math.min(1, 1280 / Math.max(foto.width, foto.height));
    const tela = el('canvas', { width: Math.max(1, Math.round(foto.width * escala)), height: Math.max(1, Math.round(foto.height * escala)) });
    const ctx = tela.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tela.width, tela.height);
    ctx.drawImage(foto, 0, 0, tela.width, tela.height);
    const pronta = await new Promise(ok => tela.toBlob(ok, 'image/jpeg', 0.88));
    tirarAnexo(); anexo = pronta; mostrarPrevia(anexo);
  } catch { avisar('Não consegui abrir essa imagem.'); }
}

/* ---------- menu, galeria e entrada ---------- */
function abrirMenu() { $('lateral').classList.add('aberta'); $('sombra').hidden = false; $('menu').setAttribute('aria-expanded', 'true'); $('nova').focus(); }
function fecharMenu() {
  if (!$('lateral').classList.contains('aberta')) return;
  $('lateral').classList.remove('aberta'); $('sombra').hidden = true; $('menu').setAttribute('aria-expanded', 'false'); $('menu').focus();
}
function abrirGaleria() {
  const itens = arquivo.listar().flatMap(c => c.mensagens.filter(m => m.pedido && fonte(m)).map(m => [c, m]));
  $('grade').replaceChildren(...(itens.length ? itens.map(([c, m]) =>
    el('button', { type: 'button', 'aria-label': `Abrir a conversa deste desenho: ${c.titulo}`, onclick: () => { $('galeria').close(); abrir(c); } },
      el('img', { src: fonte(m), alt: '', loading: 'lazy' }))) : [el('p', {}, 'Os desenhos que você pedir aparecem aqui.')]));
  fecharMenu(); $('galeria').showModal();
}
function depoisDeEntrar() {
  window.zartConsent.perguntar();
  if (configurada()) ligar().catch(() => { /* o erro aparece quando a pessoa enviar algo */ });
  else avisar('A ZART IA ainda não foi ligada: falta conectar o Firebase no arquivo config.js.');
}
function jaEntrou() { try { return localStorage.getItem(CHAVE_ENTRADA) === '1'; } catch { return false; } }

$('form').addEventListener('submit', e => { e.preventDefault(); enviar($('texto').value); });
$('texto').addEventListener('input', ajustarAltura);
$('texto').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); $('form').requestSubmit(); }
});
$('texto').addEventListener('paste', e => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); anexar(f); } });
$('parar').addEventListener('click', () => { controle?.abort(); });
$('anexar').addEventListener('click', () => $('arquivo').click());
$('arquivo').addEventListener('change', e => anexar(e.target.files[0]));
$('tirarAnexo').addEventListener('click', tirarAnexo);
$('modoDesenho').addEventListener('click', () => { marcarDesenho($('modoDesenho').getAttribute('aria-pressed') !== 'true'); $('texto').focus(); });
for (const [chave, m] of Object.entries(MATERIAS)) $('materia').append(el('option', { value: chave }, m.nome));
for (const [chave, m] of Object.entries(CONFIG.modelos)) {
  $('modelo').append(el('option', { value: chave }, m.nome));
  const peca = el('label', {}, el('input', { type: 'radio', name: 'peca', value: chave }), el('b', {}, m.nome.replace(/^Zart /, '')), el('small', {}, m.resumo));
  peca.firstChild.after(icone(PECAS[chave] || PECAS.rei));
  peca.firstChild.addEventListener('change', () => { $('modelo').value = chave; $('modelo').dispatchEvent(new Event('change')); });
  $('pecas').append(peca);
}
for (const campo of ['materia', 'modelo']) $(campo).addEventListener('change', () => {
  atual[campo] = $(campo).value; marcarPeca();
  if (atual.mensagens.length) guardar(atual);
});
$('nova').addEventListener('click', () => { abrir(novaConversa()); $('texto').focus(); });
$('menu').addEventListener('click', abrirMenu);
$('sombra').addEventListener('click', fecharMenu);
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenu(); });
$('abrirGaleria').addEventListener('click', abrirGaleria);
document.querySelectorAll('[data-fechar]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('[data-ideia]').forEach(b => b.addEventListener('click', () => { $('texto').value = b.dataset.ideia; ajustarAltura(); $('texto').focus(); }));
$('apagarTudo').addEventListener('click', async () => {
  if (!confirm('Apagar todas as conversas e desenhos deste navegador? Não dá para desfazer.')) return;
  controle?.abort(); await arquivo.apagarTudo(); sobreVoce = ''; guardarSobre(); abrir(novaConversa()); avisar('Tudo apagado deste navegador.');
});
$('tema').addEventListener('click', () => { usarTema(document.documentElement.dataset.tema !== 'claro'); lembrarTema(); });
window.zartConsent.onChange(lembrarTema);
window.zartConsent.onChange(guardarSobre);
$('busca').addEventListener('input', mostrarLista);
$('abrirSobre').addEventListener('click', () => { fecharMenu(); $('campoSobre').value = sobreVoce; $('sobre').showModal(); });
$('formSobre').addEventListener('submit', e => {
  e.preventDefault(); sobreVoce = $('campoSobre').value.trim(); guardarSobre(); $('sobre').close();
  avisar(sobreVoce ? 'Pronto, a ZART IA vai levar isso em conta.' : 'Preferências apagadas.');
});
window.zartConsent.onChange(aceitou => (aceitou ? arquivo.gravarTudo() : arquivo.limparDisco()));

// Esc não pula a entrada: sem aceite, a tela volta e nada é enviado.
$('entrada').addEventListener('cancel', e => e.preventDefault());
$('entrada').addEventListener('close', () => { if (!entrou) $('entrada').showModal(); });
$('formEntrada').addEventListener('submit', e => {
  e.preventDefault();
  if (!$('aceite').checked) return;
  entrou = true;
  try { localStorage.setItem(CHAVE_ENTRADA, '1'); } catch { /* pergunta de novo na próxima visita */ }
  $('entrada').close(); depoisDeEntrar();
});

try { usarTema(localStorage.getItem(CHAVE_TEMA) === 'claro'); } catch { usarTema(false); }
try { sobreVoce = localStorage.getItem(CHAVE_SOBRE) || ''; } catch { /* sem armazenamento */ }
atual = novaConversa();
$('modelo').value = CONFIG.modeloPadrao; marcarPeca();
await arquivo.carregar();
mostrarLista();
entrou = jaEntrou();
if (entrou) depoisDeEntrar(); else $('entrada').showModal();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
