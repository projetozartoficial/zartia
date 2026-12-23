/*
 * Blocos especiais que a IA pode escrever: quiz, cartoes, grafico, slides e html (abrir na tela).
 * O conteúdo chega como JSON e é conferido campo por campo antes de aparecer, sempre como texto.
 */
import { el } from './texto.js';

const texto = (v, max = 600) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max) : '');
const lista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const falhar = msg => { throw new Error(msg); };

function quiz(d) {
  const perguntas = lista(d.perguntas, 40).map(p => ({
    pergunta: texto(p?.pergunta), opcoes: lista(p?.opcoes, 6).map(o => texto(o)), certa: p?.certa, explicacao: texto(p?.explicacao, 1000),
  })).filter(p => p.pergunta && p.opcoes.length > 1 && Number.isInteger(p.certa) && p.opcoes[p.certa] !== undefined);
  if (!perguntas.length) falhar('quiz vazio');
  const caixa = el('section', { class: 'bloco', 'aria-label': 'Quiz' });
  let n = 0, pontos = 0;
  const mostrar = () => {
    if (n === perguntas.length) {
      caixa.replaceChildren(el('p', { class: 'grande-bloco', role: 'status' }, `Você acertou ${pontos} de ${perguntas.length}.`),
        el('button', { type: 'button', class: 'mini', onclick: () => { n = pontos = 0; mostrar(); } }, 'Fazer de novo'));
      return;
    }
    const p = perguntas[n], retorno = el('div', { role: 'status' });
    const botoes = p.opcoes.map((o, i) => el('button', { type: 'button', class: 'opcao', onclick: () => {
      botoes.forEach((b, k) => { b.disabled = true; if (k === p.certa) b.classList.add('certa'); });
      if (i === p.certa) pontos++; else botoes[i].classList.add('errada');
      const seguir = el('button', { type: 'button', class: 'mini', onclick: () => { n++; mostrar(); } }, n + 1 < perguntas.length ? 'Próxima' : 'Ver resultado');
      retorno.append(el('p', {}, el('strong', {}, i === p.certa ? 'Certo. ' : `A certa era: ${p.opcoes[p.certa]}. `), p.explicacao), seguir);
      seguir.focus({ preventScroll: true });
    } }, o));
    caixa.replaceChildren(el('p', { class: 'fraco' }, `${n + 1} de ${perguntas.length}`), el('p', {}, el('strong', {}, p.pergunta)), ...botoes, retorno);
  };
  mostrar();
  return caixa;
}

function cartoes(d) {
  const cs = lista(d.cartoes, 80).map(c => [texto(c?.frente), texto(c?.verso, 1000)]).filter(c => c[0] && c[1]);
  if (!cs.length) falhar('sem cartões');
  let n = 0, verso = false;
  const conta = el('p', { class: 'fraco' }), carta = el('button', { type: 'button', class: 'carta', 'aria-live': 'polite', onclick: () => { verso = !verso; mostrar(); } });
  const mostrar = () => {
    conta.textContent = `Cartão ${n + 1} de ${cs.length} · toque para virar`;
    carta.replaceChildren(el('small', {}, verso ? 'Resposta' : 'Pergunta'), cs[n][verso ? 1 : 0]);
  };
  const ir = p => () => { n = (n + p + cs.length) % cs.length; verso = false; mostrar(); };
  mostrar();
  return el('section', { class: 'bloco', 'aria-label': 'Flashcards' }, conta, carta, el('div', { class: 'botoes' },
    el('button', { type: 'button', class: 'mini', onclick: ir(-1) }, 'Anterior'), el('button', { type: 'button', class: 'mini', onclick: ir(1) }, 'Próximo')));
}

const NS = 'http://www.w3.org/2000/svg';
function svg(tag, props, conteudo) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) n.setAttribute(k, v);
  if (conteudo !== undefined) n.textContent = conteudo;
  return n;
}
function grafico(d) {
  const rotulos = lista(d.rotulos, 40).map(r => texto(r, 60)), valores = lista(d.valores, 40).map(Number);
  if (!rotulos.length || rotulos.length !== valores.length || !valores.every(Number.isFinite)) falhar('dados do gráfico incompletos');
  const titulo = texto(d.titulo, 120) || 'Gráfico', unidade = texto(d.unidade, 12);
  const mostrarN = v => (unidade === 'R$' ? 'R$ ' : '') + v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + (unidade && unidade !== 'R$' ? (unidade === '%' ? '%' : ' ' + unidade) : '');
  const min = Math.min(0, ...valores), max = Math.max(0, ...valores), faixa = max - min || 1;
  const desc = titulo + ': ' + rotulos.map((r, i) => `${r} ${mostrarN(valores[i])}`).join('; ');
  let desenho;
  if (d.tipo === 'linha') {
    const W = 640, H = 300, x = i => 20 + (rotulos.length > 1 ? i * (W - 40) / (rotulos.length - 1) : (W - 40) / 2), y = v => 30 + (max - v) / faixa * (H - 80);
    desenho = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': desc, class: 'grafico' });
    desenho.append(svg('line', { x1: 20, x2: W - 20, y1: y(0), y2: y(0), class: 'eixo' }), svg('polyline', { points: valores.map((v, i) => `${x(i)},${y(v)}`).join(' '), class: 'linha' }));
    const passo = Math.ceil(rotulos.length / 7);
    valores.forEach((v, i) => {
      desenho.append(svg('circle', { cx: x(i), cy: y(v), r: 5, class: 'ponto' }));
      if (i % passo) return;
      const anchor = i === 0 && rotulos.length > 1 ? 'start' : i === rotulos.length - 1 && i ? 'end' : 'middle';
      desenho.append(svg('text', { x: x(i), y: y(v) - 12, 'text-anchor': anchor }, mostrarN(v)), svg('text', { x: x(i), y: H - 10, 'text-anchor': anchor, class: 'rotulo' }, rotulos[i].slice(0, 12)));
    });
  } else {
    desenho = el('div', { class: 'barras', role: 'img', 'aria-label': desc }, ...rotulos.flatMap((r, i) => {
      const barra = el('i', { class: valores[i] < 0 ? 'negativa' : '' });
      barra.style.marginLeft = `${(Math.min(0, valores[i]) - min) / faixa * 100}%`; barra.style.width = `${Math.abs(valores[i]) / faixa * 100}%`;
      return [el('span', {}, r), el('span', { class: 'trilho' }, barra), el('b', {}, mostrarN(valores[i]))];
    }));
  }
  return el('section', { class: 'bloco', 'aria-label': titulo }, el('p', {}, el('strong', {}, titulo)), desenho);
}

function apresentacao(d) {
  const dados = { titulo: texto(d.titulo, 140) || 'Apresentação', slides: lista(d.slides, 40).map(s => ({
    titulo: texto(s?.titulo, 140), pontos: lista(s?.pontos, 10).map(p => texto(p, 400)).filter(Boolean), notas: texto(s?.notas, 3000) })).filter(s => s.titulo) };
  if (!dados.slides.length) falhar('sem slides');
  const baixar = el('button', { type: 'button', class: 'principal' }, 'Baixar PowerPoint');
  baixar.addEventListener('click', async () => {
    baixar.disabled = true; baixar.textContent = 'Montando…';
    try { const a = await import('./arquivos.js'); a.salvarArquivo(a.nomeDeArquivo(dados.titulo) + '.pptx', await a.criarSlides(dados)); baixar.textContent = 'Baixar PowerPoint'; }
    catch { baixar.textContent = 'Não deu certo. Tentar de novo'; }
    baixar.disabled = false;
  });
  return el('section', { class: 'bloco', 'aria-label': 'Apresentação' }, el('p', {}, el('strong', {}, dados.titulo)),
    el('ol', {}, ...dados.slides.map(s => el('li', {}, s.titulo, s.pontos.length ? el('ul', {}, ...s.pontos.map(p => el('li', {}, p))) : null))), baixar);
}

const TIPOS = { quiz, cartoes, grafico, slides: apresentacao };
export const ehBloco = l => Object.hasOwn(TIPOS, l);
export function montarBloco(tipo, codigo, completo) {
  if (!completo) return el('p', { class: 'pensando' }, 'Montando…');
  try { return TIPOS[tipo](JSON.parse(codigo)); }
  catch { return el('p', { class: 'erro' }, 'A IA montou esse bloco com erro. Peça para ela fazer de novo.'); }
}

/**
 * Abre um site ou jogo feito pela IA. Roda isolado: sandbox sem acesso à página, às conversas
 * ou ao armazenamento, e sem internet (visualizar.html bloqueia qualquer envio).
 */
export function abrirNaTela(codigo) {
  const janela = document.getElementById('tela'), lugar = document.getElementById('telaLugar');
  const quadro = el('iframe', { src: 'visualizar.html', sandbox: 'allow-scripts allow-pointer-lock', title: 'Site ou jogo feito pela IA' });
  quadro.addEventListener('load', () => quadro.contentWindow?.postMessage({ zartHtml: codigo }, '*'), { once: true });
  lugar.replaceChildren(quadro);
  janela.addEventListener('close', () => lugar.replaceChildren(), { once: true });
  janela.showModal();
}
