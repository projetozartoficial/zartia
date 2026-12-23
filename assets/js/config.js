/*
 * Configuração da ZART IA — é o único arquivo que precisa ser editado.
 *
 * O bloco "firebase" é a identificação pública do projeto (o Firebase foi feito
 * para ela ficar no site). NUNCA coloque aqui chave do Gemini, da OpenAI ou de
 * conta de serviço: a chave do Gemini fica guardada nos servidores do Firebase.
 */
export const CONFIG = {
  firebase: {
    apiKey: 'AIzaSyCs86DKUwHTjDBL9RN0LMsZaLaWIVaeuQA',
    authDomain: 'zartia.firebaseapp.com',
    projectId: 'zartia',
    appId: '1:453994855278:web:b6d5926fb57b3454e4df7f',
  },

  // Chave pública do reCAPTCHA Enterprise (App Check). Sem ela a IA não liga.
  chaveRecaptcha: '6Lcsgk8uAAAAAJJuB4lWa1jno_aC1Z1vUxef9g6i',

  // Modelos da ZART IA: cada um tem nome, jeito de responder e motor. O motor é o Gemini, do Google,
  // e isso precisa continuar escrito no site. "motores" são tentados em ordem quando o limite grátis acaba.
  // Mais fortes, só pagos: 'gemini-4-neon' e 'gemini-4-carbon' (leia o README antes).
  modelos: {
    rei: {
      nome: 'Zart Rei 1', resumo: 'o mais inteligente',
      motores: ['gemini-4-hydrogen', 'gemini-helium', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'],
      jeito: 'Você é o Zart Rei 1, o modelo mais inteligente da ZART IA. Pense com calma, resolva por etapas, confira o resultado e aponte riscos ou erros que a pessoa não viu.',
    },
    cavaleiro: {
      nome: 'Zart Cavaleiro 1', resumo: 'o mais rápido',
      motores: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'],
      jeito: 'Você é o Zart Cavaleiro 1, o modelo rápido da ZART IA. Responda curto e direto, em poucas frases, a não ser que peçam detalhes. Se a tarefa for difícil, sugira trocar para o Zart Rei 1.',
    },
    artista: {
      nome: 'Zart Artista 1', resumo: 'feito para desenhar',
      motores: ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
      jeito: 'Você é o Zart Artista 1, o modelo de desenho da ZART IA. Aja como diretor de arte: quando a pessoa descrever uma cena, personagem ou objeto, desenhe, escolhendo luz, cores, enquadramento e estilo que valorizem a ideia. Depois do desenho, sugira uma mudança em uma frase. Pergunta comum você responde normalmente.',
    },
  },
  modeloPadrao: 'rei',

  // 'gratis'  = Pollinations (sem custo, 1 desenho a cada 15 s, com marca d'água)
  // 'gemini'  = Nano Banana (melhor e edita imagens, mas é PAGO por desenho: leia o README antes)
  motorDeDesenho: 'gratis',
  modeloDeDesenho: 'gemini-nano-banana-3',
};
