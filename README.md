# ZART IA

Assistente que conversa e desenha, em português. Um projeto do grupo Zart.

Site: https://projetozartoficial.github.io/zartia/

- Conversa: Gemini, pelo Firebase AI Logic (a chave do Gemini fica no servidor do Firebase)
- Desenho: Pollinations (grátis, 1 a cada 15 s, com marca d'água) ou Nano Banana (pago)
- Histórico só no navegador da pessoa, e só com permissão. Sem login e sem banco de dados.

## Como ligar

1. **Firebase**: crie um projeto em console.firebase.google.com (plano grátis, Spark) e adicione um app **Web**. Copie o `firebaseConfig`.
2. **IA**: no projeto, abra **AI Services > AI Logic > Começar** e escolha **Gemini Developer API**. Não copie a chave do Gemini para o site.
3. **reCAPTCHA**: em console.cloud.google.com/security/recaptcha, no mesmo projeto, crie uma chave do tipo **Web**, sem caixa de seleção, para o domínio `projetozartoficial.github.io`.
4. **App Check**: no Firebase, **Segurança > App Check > Apps**, registre o app com essa chave. Em **APIs**, confira se **Firebase AI Logic** está como **Aplicado**.
5. Preencha `assets/js/config.js`.
6. **GitHub Pages**: Settings > Pages > Deploy from a branch > `main` / root.

## Antes de usar modelos pagos (`gemini-4-neon`, `gemini-4-carbon` ou `motorDeDesenho: 'gemini'`)

Cada resposta ou desenho passa a ser cobrado na sua conta (plano Blaze). O site é público e não tem login, então qualquer visitante gastaria o seu dinheiro. Antes de ligar: teto de gastos, alerta de orçamento e login com limite por pessoa conferido no servidor.

## Planos e chaves de ativação (ainda não ligado no site)

Free (grátis, limitado), Pro (R$ 129,99) e Ultra (R$ 499,99), por chave ou login. O código está em `functions/` e precisa do plano Blaze. Falta: login no site, limites por plano conferidos no servidor, pagamento e páginas legais de venda. Testes: `cd functions && npm install && npm test`.

## Modelos Zart

Zart Rei 1 (inteligente), Zart Cavaleiro 1 (rápido) e Zart Artista 1 (desenho) ficam em `assets/js/config.js`. Para criar outro, copie um bloco e mude nome, jeito e motores. Eles funcionam sobre o Gemini, e o site avisa isso.

## Estrutura

- `index.html`, `assets/css/app.css` — tela
- `assets/js/app.js` — botões e mensagens
- `assets/js/ia.js` — conversa e instruções da IA
- `assets/js/estudos.js` — modos de estudo (guias próprios; para criar outro, copie um bloco)
- `assets/js/desenho.js` — geração das imagens
- `assets/js/texto.js` — mostra a resposta sem executar código (anti-XSS)
- `assets/js/arquivos.js` — cria Word, Excel, PowerPoint e PDF no navegador
- `assets/js/blocos.js` — quiz, flashcards, gráfico, slides e abrir site/jogo
- `visualizar.html` — quadro isolado onde rodam os sites e jogos
- `vendor/` — JSZip e PptxGenJS (MIT)
- `assets/js/armazenamento.js` — histórico no navegador
- `assets/js/consent.js`, `privacidade.html`, `termos.html`, `reembolso.html` — LGPD e CDC
- `firestore.rules` — banco fechado, por precaução

Responsável: wasmorf · Grupo Zart · projetozart@gmail.com
