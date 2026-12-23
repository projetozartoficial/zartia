/*
 * Transforma a resposta da IA (Markdown simples) em elementos da página.
 * Segurança: nada aqui usa innerHTML. Todo texto entra por textContent, então
 * código escrito pela pessoa ou pela IA aparece como texto e nunca é executado.
 */
import { abrirNaTela, ehBloco, montarBloco } from './blocos.js';

export function el(tag, props = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...filhos.filter(f => f !== null && f !== undefined));
  return n;
}

const INLINE = /(`[^`\n]+`)|(\*\*[^\n]+?\*\*)|(\*[^*\s][^*\n]*\*)|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/;

function emLinha(texto, destino) {
  let resto = texto;
  while (resto) {
    const m = INLINE.exec(resto);
    if (!m) { destino.append(resto); return; }
    if (m.index) destino.append(resto.slice(0, m.index));
    if (m[1]) destino.append(el('code', {}, m[1].slice(1, -1)));
    else if (m[2]) { const b = el('strong'); emLinha(m[2].slice(2, -2), b); destino.append(b); }
    else if (m[3]) { const i = el('em'); emLinha(m[3].slice(1, -1), i); destino.append(i); }
    else destino.append(el('a', { href: m[5], target: '_blank', rel: 'noopener noreferrer nofollow' }, m[4]));
    resto = resto.slice(m.index + m[0].length);
  }
}
const comTexto = (tag, t) => { const n = el(tag); emLinha(t, n); return n; };

export function baixarTexto(nome, conteudo, tipo = 'text/plain') {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo + ';charset=utf-8' }));
  el('a', { href: url, download: nome }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const EXTENSOES = { python: 'py', py: 'py', javascript: 'js', js: 'js', typescript: 'ts', html: 'html', css: 'css', json: 'json', csv: 'csv',
  java: 'java', c: 'c', cpp: 'cpp', 'c++': 'cpp', 'c#': 'cs', csharp: 'cs', sql: 'sql', markdown: 'md', md: 'md', php: 'php', gdscript: 'gd', plantuml: 'puml', svg: 'svg', xml: 'xml' };
const extensao = l => (Object.hasOwn(EXTENSOES, l.toLowerCase()) ? EXTENSOES[l.toLowerCase()] : 'txt');

function blocoDeCodigo(linguagem, codigo, completo) {
  const copiar = el('button', { type: 'button', class: 'mini' }, 'Copiar');
  copiar.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(codigo); copiar.textContent = 'Copiado'; }
    catch { copiar.textContent = 'Não deu pra copiar'; }
    setTimeout(() => { copiar.textContent = 'Copiar'; }, 1800);
  });
  return el('div', { class: 'codigo' },
    el('div', { class: 'codigo-topo' }, el('span', {}, linguagem || 'código'),
      el('div', { class: 'lado' },
        completo && /^(html|svg)$/i.test(linguagem) ? el('button', { type: 'button', class: 'mini', onclick: () => abrirNaTela(codigo) }, 'Abrir') : null,
        el('button', { type: 'button', class: 'mini', onclick: () => baixarTexto('zart-ia.' + extensao(linguagem), codigo) }, 'Baixar'), copiar)),
    el('pre', { tabindex: '0' }, el('code', {}, codigo)));
}

const celulas = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());

export function formatar(texto) {
  const saida = document.createDocumentFragment();
  const linhas = texto.replace(/\r/g, '').split('\n');
  let i = 0;
  while (i < linhas.length) {
    const l = linhas[i];
    if (!l.trim()) { i++; continue; }

    const cerca = /^\s*```\s*([\w+#.-]*)/.exec(l);
    if (cerca) {
      const cod = [];
      for (i++; i < linhas.length && !/^\s*```\s*$/.test(linhas[i]); i++) cod.push(linhas[i]);
      const completo = i < linhas.length;
      i++;
      saida.append(ehBloco(cerca[1]) ? montarBloco(cerca[1], cod.join('\n'), completo) : blocoDeCodigo(cerca[1], cod.join('\n'), completo));
      continue;
    }
    const titulo = /^(#{1,6})\s+(.*)/.exec(l);
    if (titulo) { saida.append(comTexto(titulo[1].length < 3 ? 'h3' : 'h4', titulo[2])); i++; continue; }

    if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|[\s:|-]+\|\s*$/.test(linhas[i + 1] || '')) {
      const cab = el('tr', {}, ...celulas(l).map(c => comTexto('th', c)));
      const corpo = el('tbody'), tabela = el('table', {}, el('thead', {}, cab), corpo);
      for (i += 2; i < linhas.length && /^\s*\|.*\|\s*$/.test(linhas[i]); i++)
        corpo.append(el('tr', {}, ...celulas(linhas[i]).map(c => comTexto('td', c))));
      saida.append(el('div', { class: 'tabela', tabindex: '0' }, tabela),
        el('button', { type: 'button', class: 'mini', onclick: async e => {
          const botao = e.currentTarget;
          try {
            const a = await import('./arquivos.js');
            a.salvarArquivo('zart-ia-planilha.xlsx', await a.criarExcel([...tabela.rows].map(r => [...r.cells].map(c => c.textContent))));
          } catch { botao.textContent = 'Não deu certo. Tentar de novo'; }
        } }, 'Baixar para o Excel'));
      continue;
    }
    const item = /^\s*([-*•]|\d+[.)])\s+/;
    if (item.test(l)) {
      const numerada = /^\s*\d/.test(l);
      const lista = el(numerada ? 'ol' : 'ul', numerada ? { start: parseInt(l.trim(), 10) } : {});
      for (; i < linhas.length && item.test(linhas[i]) && /^\s*\d/.test(linhas[i]) === numerada; i++)
        lista.append(comTexto('li', linhas[i].replace(item, '')));
      saida.append(lista);
      continue;
    }
    const p = el('p');
    let primeira = true;
    do {
      if (!primeira) p.append(el('br'));
      emLinha(linhas[i], p); primeira = false; i++;
    } while (i < linhas.length && linhas[i].trim() && !/^\s*(```|#{1,6}\s|\||[-*•]\s|\d+[.)]\s)/.test(linhas[i]));
    saida.append(p);
  }
  return saida;
}
