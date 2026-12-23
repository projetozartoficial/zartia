/* Lê o pedido [[DESENHO|...]] que a IA escreve e gera a imagem de verdade. */
import { CONFIG } from './config.js';
import { ligar, paraParte, traduzirErro, ErroIA } from './ia.js';

const TAMANHOS = { quadrado: [1024, 1024, '1:1'], deitado: [1280, 720, '16:9'], 'em-pe': [720, 1280, '9:16'] };
const MARCA = /\[\[DESENHO\|(quadrado|deitado|em-pe)\|(novo|editar)\|([^\]|]{3,1200})\]\]/;
const INTERVALO = 15500;

/** Separa o texto que a pessoa lê do pedido de desenho (inclusive no meio da digitação). */
export function separar(bruto) {
  const m = MARCA.exec(bruto);
  let visivel = bruto.replace(/\[\[DESENHO[\s\S]*?(\]\]|$)/g, '');
  visivel = visivel.replace(/\[(\[[A-Z]{0,7})?$/, '').trim();
  return { visivel, pedido: m ? { formato: m[1], modo: m[2], descricao: m[3].trim(), semente: novaSemente() } : null };
}
export const novaSemente = () => crypto.getRandomValues(new Uint32Array(1))[0] % 1e9;

const espera = (ms, parar) => new Promise((ok, erro) => {
  if (parar?.aborted) return erro(new DOMException('', 'AbortError'));
  const t = setTimeout(ok, ms);
  parar?.addEventListener('abort', () => { clearTimeout(t); erro(new DOMException('', 'AbortError')); }, { once: true });
});

let proximaVaga = 0;
async function gratis(pedido, avisar, parar) {
  const [w, h] = TAMANHOS[pedido.formato];
  const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(pedido.descricao.slice(0, 900)) +
    `?width=${w}&height=${h}&seed=${pedido.semente}&safe=true`;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    // O serviço grátis aceita um desenho a cada 15 segundos: espera a vez.
    while (proximaVaga > Date.now()) {
      avisar(`Na fila do desenho: ${Math.ceil((proximaVaga - Date.now()) / 1000)} s`);
      await espera(Math.min(1000, proximaVaga - Date.now()), parar);
    }
    proximaVaga = Date.now() + INTERVALO;
    avisar('Desenhando…');
    let r;
    try {
      r = await fetch(url, { signal: parar, referrerPolicy: 'origin', credentials: 'omit' });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      return { url: await comoImagem(url) }; // o serviço pode não liberar o download direto
    }
    if (r.ok && /^image\/(jpeg|png|webp)/.test(r.headers.get('content-type') || '')) return { blob: await r.blob() };
    if (r.status !== 429 && r.status < 500) throw new ErroIA('O serviço de desenho não aceitou esse pedido. Tenta descrever de outro jeito.');
  }
  throw new ErroIA('O serviço grátis de desenho está cheio agora. Tenta de novo daqui a um minuto.');
}
const comoImagem = url => new Promise((ok, erro) => {
  const i = new Image();
  i.onload = () => ok(url);
  i.onerror = () => erro(new ErroIA('Não consegui buscar o desenho. Confere a internet e tenta de novo.'));
  i.src = url;
});

async function gemini(pedido, avisar, base) {
  avisar('Desenhando…');
  try {
    const { ai, servico } = await ligar();
    const modelo = ai.getGenerativeModel(servico, {
      model: CONFIG.modeloDeDesenho,
      generationConfig: { responseModalities: [ai.ResponseModality.IMAGE], imageConfig: { aspectRatio: TAMANHOS[pedido.formato][2] } },
    });
    const partes = [{ text: pedido.descricao }];
    if (pedido.modo === 'editar' && base) partes.push(await paraParte(base));
    const { response } = await modelo.generateContent(partes);
    const img = response.inlineDataParts()?.[0]?.inlineData;
    if (!img || !/^image\/(png|jpeg|webp)$/.test(img.mimeType)) throw new ErroIA('A IA não devolveu imagem. Tenta descrever de outro jeito.');
    return { blob: new Blob([Uint8Array.from(atob(img.data), c => c.charCodeAt(0))], { type: img.mimeType }) };
  } catch (e) { throw traduzirErro(e); }
}

export const desenhar = (pedido, { avisar, parar, base }) =>
  CONFIG.motorDeDesenho === 'gemini' ? gemini(pedido, avisar, base) : gratis(pedido, avisar, parar);
