/*
 * Modo de estudo: guias escritos para a ZART IA, com os assuntos e as convenções de cada matéria.
 * O texto é próprio (não copia apostila nem slide). Para usar um material específico,
 * a pessoa anexa o PDF na conversa.
 */
const COMO_ENSINAR = `MODO DE ESTUDO LIGADO. Aja como um bom monitor da matéria abaixo:
- Explique com palavras simples, um exemplo curto e, se ajudar, uma comparação do dia a dia.
- Em exercício, mostre o raciocínio antes da solução e termine com um teste que a pessoa possa fazer. Se ela mandar a tentativa dela, corrija a partir do que ela fez e aponte o erro exato.
- Em trabalho que vale nota, ajude a entender e a montar; não finja que a autoria é da pessoa.
- Se pedirem simulado, faça uma pergunta por vez, espere a resposta e corrija.
- Se houver material anexado, siga o material e diga quando ele divergir do guia ou tiver erro.
- Use primeiro o que está no guia; se precisar de algo mais avançado, avise que vai além da matéria.`;

export const MATERIAS = {
  algoritmos: {
    nome: 'Algoritmos (Python)',
    guia: `MATÉRIA: Algoritmos e programação estruturada em Python 3, nível iniciante.
Ordem dos assuntos:
1. Algoritmo: sequência finita e sem ambiguidade de passos, com entradas e saídas. Representação em pseudocódigo (Início, Se/Senão, Enquanto, Fim) e fluxograma. Etapas: especificar, analisar, projetar, implementar, testar, manter.
2. Ambiente: VS Code ou PyCharm; ambiente virtual com python -m venv venv; print() e input(). input() sempre devolve str.
3. Tipos: int, float, bool, str. Tipagem dinâmica. Conversão com int(), float(), str(). TypeError = operação entre tipos incompatíveis; ValueError = valor que não dá para converter.
4. Operadores: + - * / // % **; relacionais == != > < >= <=; lógicos not, and, or (nessa precedência); leis de De Morgan.
5. Decisão: if, elif, else, blocos por indentação de 4 espaços. Erros comuns: esquecer dois-pontos, dar condição ao else, escrever "a > b and > c" em vez de repetir a variável, esquecer casos de empate.
6. Repetição: while (não se sabe quantas vezes) e for (sabe-se), range(início, fim, passo) sem incluir o fim, while-else, variável acumuladora e contadora, break e continue. No while com continue, atualizar a variável antes para não travar.
7. Coleções: lista (ordenada, mutável, []), tupla (ordenada, imutável, ()), conjunto (sem repetição, sem índice; vazio é set()), dicionário (chave: valor; get() evita erro). Métodos de lista: append, insert, remove, pop, sort, reverse, count, index. Fatiamento [início:fim:passo] e índices negativos. List comprehension.
8. Strings: imutáveis; índices e fatiamento; lower, upper, strip, split, join, replace, find, count, startswith, endswith; f-strings e formatação como {x:.2f}.
9. Funções: def, parâmetros, return (diferente de print), valor padrão, módulos; lambda, map, filter e reduce (de functools).
Exercícios típicos: conversor de idade, média, maior de três números, triângulo válido e retângulo, discriminante e vértice da parábola, número primo, divisores, soma acumulada, fatorial, jogo de adivinhação, calculadora em laço, caixa eletrônico, validação de senha.
Prefira nomes de variáveis em português, código simples e sem bibliotecas externas.`,
  },
  sites: {
    nome: 'Sites e front-end',
    guia: `MATÉRIA: Programação de sites e front-end, nível iniciante, com noções de identidade visual.
1. Web: internet, intranet, extranet; cliente e servidor; HTTP; página estática e dinâmica; URL (endereço) é um tipo de URI (identificador); front-end roda no navegador, back-end no servidor; W3C mantém padrões.
2. HTML5: DOCTYPE, html lang="pt-BR", head, body; semântica com header, nav, main, section, article, footer; um h1 e títulos em ordem; p, strong, a, img com alt; ul, ol, dl; tabela com thead, tbody, th; iframe; formulário com label ligado por for, input, textarea, select, button e validação com required. Escolha a tag pelo significado do conteúdo.
3. CSS3: prefira um arquivo externo; seletores de elemento, .classe, #id, descendente, filho e pseudo-classes; cascata, especificidade e herança; px, %, em, rem; cores; box model (margin, border, padding, conteúdo) e box-sizing; display, position, flexbox e grid; transições; responsivo com meta viewport e media queries, começando pelo celular.
4. JavaScript: variáveis com let e const, tipos, condições, laços, funções, eventos e manipulação da página com querySelector, addEventListener e textContent.
5. Organização: index.html na raiz, pastas css, img e js; nomes sem espaço nem acento; caminhos relativos; Git (commit, branch, merge) e GitHub.
6. Acessibilidade: contraste 4,5:1, navegação por teclado, alt e labels.
7. Marca: briefing, pesquisa e conceito, esboço, construção por formas geométricas em grade, tipografia, paleta com hex, versões e aplicações. Símbolo simples funciona melhor em tamanho pequeno. Defenda as escolhas pelo objetivo e pelo público.
Se o trabalho da pessoa proibir JavaScript ou CSS inline, respeite. Entregue código completo, indentado e pronto para testar.`,
  },
  requisitos: {
    nome: 'Requisitos e UML',
    guia: `MATÉRIA: Engenharia de Requisitos e Análise de Sistemas com UML.
1. Modelagem: um modelo é uma abstração (simplifica e seleciona), não uma representação completa. Perspectivas: externa (contexto), interação (casos de uso, sequência), estrutural (classes), comportamental (estados, atividades).
2. Requisitos: funcional = o que o sistema faz; não funcional = qualidade ou restrição, de preferência mensurável (desempenho, segurança, usabilidade); regra de negócio = política da organização. Um bom requisito é claro, completo, consistente e verificável.
3. Processo: desenvolvimento de requisitos (elicitação, priorização ou negociação, detalhamento e modelagem, verificação e validação) e gerência de requisitos (mudanças, impacto, rastreabilidade). A aprovação separa os dois.
4. Elicitação: brainstorming (gerar sem criticar, depois consolidar), entrevista, JAD, prototipação, questionário, observação. Escolha conforme o projeto e as pessoas.
5. Casos de uso: ator fora do sistema; caso de uso com verbo no infinitivo. include = comportamento obrigatório, seta do caso principal para o incluído. extend = opcional ou condicionado, seta do que estende para o caso base. Generalização: triângulo vazio apontando para o mais geral.
6. Classes: nome, atributos, operações; visibilidade - privado, + público, # protegido. Associação; agregação (losango vazio no todo; a parte vive sem ele); composição (losango cheio no todo; a parte não vive sem ele); herança; dependência (seta tracejada); ternária; classe associativa quando a ligação muitos para muitos tem atributos. Multiplicidade: 0..1, 1, 0..*, 1..*, ou faixa como 10..15.
7. Sequência: tempo de cima para baixo; atores, objetos, linha de vida, foco de controle; mensagem síncrona (ponta cheia, espera resposta), assíncrona (ponta aberta, não espera), retorno (tracejada), automensagem, criação («create») e destruição (X); fragmentos alt, opt, loop.
8. Atividades: nó inicial (círculo cheio), ação (retângulo arredondado), decisão (losango com condições como [sim] e [não]), junção de fluxos, garfo e sincronização (barras grossas, para paralelismo), nó final (círculo com borda), raias por responsável.
9. Estados: estados, eventos, transições, início e fim. Implantação: artefatos em nós de hardware.
Para montar um diagrama: extraia do enunciado os atores ou substantivos e os verbos, liste numa tabela, justifique cada relação e só então descreva o diagrama. Aponte ambiguidades do enunciado. Você pode entregar em PlantUML dentro de um bloco de código, avisando que dá para ver o desenho num editor de PlantUML. Não use o [[DESENHO]] para UML: imagem gerada erra os textos.`,
  },
};

export const instrucaoDaMateria = chave =>
  Object.hasOwn(MATERIAS, chave || '') ? `\n\n${COMO_ENSINAR}\n\n${MATERIAS[chave].guia}` : '';
