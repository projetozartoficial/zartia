/*
 * Configuração da ZART IA — é o único arquivo que precisa ser editado.
 *
 * O bloco "firebase" é a identificação pública do projeto (o Firebase foi feito
 * para ela ficar no site). NUNCA coloque aqui chave do Gemini, da OpenAI ou de
 * conta de serviço: a chave do Gemini fica guardada nos servidores do Firebase.
 */
export const CONFIG = {
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: '',
  },

  // Chave pública do reCAPTCHA Enterprise (App Check). Sem ela a IA não liga.
  chaveRecaptcha: '',

  // Modelos de conversa, em ordem: se o limite grátis do primeiro acabar, tenta o próximo.
  modelosDeTexto: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'],

  // 'gratis'  = Pollinations (sem custo, 1 desenho a cada 15 s, com marca d'água)
  // 'gemini'  = Nano Banana (melhor e edita imagens, mas é PAGO por desenho: leia o README antes)
  motorDeDesenho: 'gratis',
  modeloDeDesenho: 'gemini-nano-banana-3',
};
