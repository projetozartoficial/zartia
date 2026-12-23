/*
 * Cria Word, Excel, PowerPoint e PDF dentro do navegador. Nada é enviado para servidor.
 * Word e Excel são montados aqui (são arquivos ZIP com XML); PowerPoint usa o PptxGenJS.
 */
import { el, formatar } from './texto.js';

const carregados = {};
function carregar(arquivo) {
  return carregados[arquivo] ??= new Promise((ok, erro) => {
    const s = el('script', { src: 'vendor/' + arquivo });
    s.onload = ok;
    s.onerror = () => { delete carregados[arquivo]; erro(new Error('Não consegui carregar ' + arquivo)); };
    document.head.append(s);
  });
}
export function salvarArquivo(nome, blob) {
  const url = URL.createObjectURL(blob);
  el('a', { href: url, download: nome }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const nomeDeArquivo = t => (t || 'zart-ia').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 50) || 'zart-ia';

const xml = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const RELS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACOTE = 'http://schemas.openxmlformats.org/package/2006/';
async function zipar(partes, tipo) {
  await carregar('jszip.min.js');
  const z = new window.JSZip();
  for (const [nome, conteudo] of Object.entries(partes)) z.file(nome, CAB + conteudo);
  return z.generateAsync({ type: 'blob', mimeType: tipo, compression: 'DEFLATE' });
}
const tipos = lista => `<Types xmlns="${PACOTE}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${lista.map(([p, t]) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('')}</Types>`;
const relacoes = lista => `<Relationships xmlns="${PACOTE}relationships">${lista.map(([t, alvo], i) => `<Relationship Id="rId${i + 1}" Type="${RELS}/${t}" Target="${alvo}"/>`).join('')}</Relationships>`;

/* ---------- Word ---------- */
function trechos(no, f = {}) {
  if (no.nodeType === 3) {
    if (!no.data) return '';
    const p = (f.c ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>' : '') + (f.b ? '<w:b/>' : '') + (f.i ? '<w:i/>' : '');
    return `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(no.data)}</w:t></w:r>`;
  }
  const t = no.tagName;
  if (t === 'BR') return '<w:r><w:br/></w:r>';
  const g = { b: f.b || t === 'STRONG' || t === 'TH', i: f.i || t === 'EM', c: f.c || t === 'CODE' };
  const dentro = [...no.childNodes].map(n => trechos(n, g)).join('');
  return t === 'A' ? dentro + trechos(document.createTextNode(` (${no.href})`), f) : dentro;
}
const par = (dentro, prop = '') => `<w:p>${prop ? `<w:pPr>${prop}</w:pPr>` : ''}${dentro}</w:p>`;
export async function criarWord(texto) {
  const caixa = el('div'); caixa.append(formatar(texto));
  const listas = [];
  const corpo = [...caixa.children].map(n => {
    if (n.tagName === 'H3') return par(trechos(n), '<w:pStyle w:val="Heading1"/>');
    if (n.tagName === 'H4') return par(trechos(n), '<w:pStyle w:val="Heading2"/>');
    if (n.tagName === 'P') return par(trechos(n));
    if (n.tagName === 'UL' || n.tagName === 'OL') {
      const ordenada = n.tagName === 'OL';
      listas.push({ ordenada, inicio: ordenada ? n.start : 1 });
      const id = listas.length;
      return [...n.children].map(li => par(trechos(li), `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr>`)).join('');
    }
    if (n.classList.contains('codigo')) return n.querySelector('pre').textContent.split('\n').map(l => par(trechos(document.createTextNode(l || ' '), { c: 1 }), '<w:shd w:val="clear" w:color="auto" w:fill="F0F1F8"/><w:spacing w:after="0"/>')).join('') + par('');
    if (n.classList.contains('tabela')) {
      const linhas = [...n.querySelectorAll('tr')], cols = Math.max(...linhas.map(l => l.cells.length)), larg = Math.floor(9000 / cols);
      const borda = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="8A90B8"/>`).join('');
      return `<w:tbl><w:tblPr><w:tblW w:w="${larg * cols}" w:type="dxa"/><w:tblBorders>${borda}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${larg}"/>`.repeat(cols)}</w:tblGrid>` +
        linhas.map((l, r) => `<w:tr>${r ? '' : '<w:trPr><w:tblHeader/></w:trPr>'}${Array.from({ length: cols }, (_, c) => `<w:tc><w:tcPr><w:tcW w:w="${larg}" w:type="dxa"/>${r ? '' : '<w:shd w:val="clear" w:color="auto" w:fill="DFE3FA"/>'}</w:tcPr>${par(l.cells[c] ? trechos(l.cells[c]) : '', '<w:spacing w:after="0"/>')}</w:tc>`).join('')}</w:tr>`).join('') + '</w:tbl>' + par('');
    }
    return '';
  }).join('');
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const nivel = (id, fmt, txt) => `<w:abstractNum w:abstractNumId="${id}"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${txt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`;
  const titulo = (id, nome, tam) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nome}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="${id.at(-1) - 1}"/></w:pPr><w:rPr><w:b/><w:color w:val="191970"/><w:sz w:val="${tam}"/></w:rPr></w:style>`;
  return zipar({
    '[Content_Types].xml': tipos([['/word/document.xml', 'wordprocessingml.document.main'], ['/word/styles.xml', 'wordprocessingml.styles'], ['/word/numbering.xml', 'wordprocessingml.numbering']]),
    '_rels/.rels': relacoes([['officeDocument', 'word/document.xml']]),
    'word/_rels/document.xml.rels': relacoes([['styles', 'styles.xml'], ['numbering', 'numbering.xml']]),
    'word/document.xml': `<w:document ${NS}><w:body>${corpo}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    'word/styles.xml': `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="23"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${titulo('Heading1', 'heading 1', 34)}${titulo('Heading2', 'heading 2', 27)}<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr></w:style></w:styles>`,
    'word/numbering.xml': `<w:numbering ${NS}>${nivel(0, 'bullet', '•')}${nivel(1, 'decimal', '%1.')}${listas.map((l, i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${l.ordenada ? 1 : 0}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${l.inicio || 1}"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`,
  }, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/* ---------- Excel ---------- */
const FUNCOES = new Set('SUM AVERAGE MIN MAX COUNT COUNTA COUNTIF COUNTIFS SUMIF SUMIFS AVERAGEIF IF AND OR NOT IFERROR ROUND ROUNDUP ROUNDDOWN INT ABS MOD POWER SQRT PRODUCT SUMPRODUCT MEDIAN MODE STDEV RANK LARGE SMALL VLOOKUP HLOOKUP INDEX MATCH TODAY DATE YEAR MONTH DAY LEN LEFT RIGHT MID UPPER LOWER TRIM CONCATENATE PMT FV PV'.split(' '));
/** Só aceita contas comuns. Fórmula que abre link, busca na internet ou chama programa vira texto. */
export function formulaSegura(t) {
  if (!/^=./.test(t) || t.length > 400) return false;
  const semTexto = t.slice(1).replace(/"[^"]*"/g, '').toUpperCase();
  if (!/^[A-Z0-9$:+\-*/(),.<>=%^& ]+$/.test(semTexto)) return false;
  return [...semTexto.matchAll(/([A-Z][A-Z0-9.]*)\s*\(/g)].every(m => FUNCOES.has(m[1]));
}
export function lerCelula(bruto) {
  const t = bruto.trim();
  if (formulaSegura(t)) return { f: t.slice(1) };
  const m = /^(-?)\s*(R\$\s*)?(-?)(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(%?)$/.exec(t);
  if (!m || /^0\d/.test(m[4]) || m[4].replace(/\D/g, '').length > 14) return { t: bruto };
  const n = Number(/^\d{1,3}(\.\d{3})+(,|$)/.test(m[4]) ? m[4].replace(/\./g, '').replace(',', '.') : m[4].replace(',', '.'));
  return { v: (m[1] || m[3] ? -n : n) / (m[5] ? 100 : 1), estilo: m[2] ? 2 : m[5] ? 3 : 0 };
}
const coluna = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
export async function criarExcel(linhas) {
  const larguras = linhas[0].map((_, c) => Math.min(50, Math.max(10, ...linhas.map(l => (l[c] || '').length + 3))));
  const dados = linhas.map((l, r) => `<row r="${r + 1}">${l.map((bruto, c) => {
    const ref = coluna(c) + (r + 1), k = r ? lerCelula(bruto) : { t: bruto };
    // Conta numa coluna de dinheiro ou porcentagem herda o formato da coluna.
    const estilo = r ? (k.f ? Math.max(0, ...linhas.slice(1).map(x => lerCelula(x[c] || '').estilo || 0)) : k.estilo || 0) : 1;
    if (k.f) return `<c r="${ref}" s="${estilo}"><f>${xml(k.f)}</f></c>`;
    if (k.v !== undefined) return `<c r="${ref}" s="${estilo}"><v>${k.v}</v></c>`;
    return `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${xml(k.t)}</t></is></c>`;
  }).join('')}</row>`).join('');
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  return zipar({
    '[Content_Types].xml': tipos([['/xl/workbook.xml', 'spreadsheetml.sheet.main'], ['/xl/worksheets/sheet1.xml', 'spreadsheetml.worksheet'], ['/xl/styles.xml', 'spreadsheetml.styles']]),
    '_rels/.rels': relacoes([['officeDocument', 'xl/workbook.xml']]),
    'xl/_rels/workbook.xml.rels': relacoes([['worksheet', 'worksheets/sheet1.xml'], ['styles', 'styles.xml']]),
    'xl/workbook.xml': `<workbook ${NS} xmlns:r="${RELS}"><sheets><sheet name="Planilha" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    'xl/worksheets/sheet1.xml': `<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${dados}</sheetData></worksheet>`,
    'xl/styles.xml': `<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF191970"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="10" applyNumberFormat="1"/></cellXfs></styleSheet>`,
  }, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

/* ---------- PowerPoint ---------- */
export async function criarSlides({ titulo, slides }) {
  await carregar('jszip.min.js'); await carregar('pptxgen.min.js');
  const p = new window.PptxGenJS();
  p.layout = 'LAYOUT_WIDE'; p.title = titulo; p.author = 'ZART IA'; p.theme = { headFontFace: 'Calibri', bodyFontFace: 'Calibri' };
  const capa = p.addSlide(); capa.background = { color: '0B1440' };
  capa.addText(titulo, { x: 0.8, y: 2.1, w: 11.7, h: 2.6, fontSize: 48, color: 'FFFFFF', valign: 'middle', fit: 'shrink' });
  for (const s of slides) {
    const q = p.addSlide(); q.background = { color: 'FFFFFF' };
    q.addText(s.titulo, { x: 0.8, y: 0.45, w: 11.7, h: 1.1, fontSize: 32, bold: true, color: '191970', valign: 'middle', fit: 'shrink' });
    const total = s.pontos.join('').length;
    if (s.pontos.length) q.addText(s.pontos.map(t => ({ text: t, options: { bullet: true, breakLine: true, paraSpaceAfter: 12 } })), { x: 0.8, y: 1.8, w: 11.7, h: 5, fontSize: total > 600 ? 16 : total > 350 ? 20 : 24, color: '1B2145', valign: 'top', fit: 'shrink' });
    if (s.notas) q.addNotes(s.notas);
  }
  return p.write({ outputType: 'blob' });
}

/* ---------- PDF: usa o "Salvar como PDF" da impressão do navegador ---------- */
export function criarPdf(titulo, texto) {
  const folha = document.getElementById('impressao'), antes = document.title;
  folha.replaceChildren(formatar(texto));
  document.title = nomeDeArquivo(titulo);
  window.addEventListener('afterprint', () => { document.title = antes; folha.replaceChildren(); }, { once: true });
  window.print();
}
