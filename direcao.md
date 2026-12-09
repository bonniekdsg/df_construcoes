# Ficha de direção de arte — DF Construções (DIR-01)

Origem: arquivo Figma "DF Construções - Landing Page" (`4CvZl29sJZWLmN2zKJjb6V`), frames
`Landing / Desktop` (10:41) e `Landing / Mobile` (19:354). Em 08/12/2026 o cliente trocou o
acabamento por um design system de referência (HTML enviado na conversa): moldura escura,
placas, Cormorant Garamond e as fotos da referência. Ficaram do código anterior, a pedido: a
logo oficial, os ícones do sprite e a seção de depoimentos (título à esquerda, três cards e
carrossel). A trava do Livro de Regras vale inteira (DIR-02): onde a referência conflita com
uma regra obrigatória, vale a regra, e o desvio está listado abaixo.

## Mercado (DIR-21, DIR-04)
Construtora residencial nova em Rio Branco (AC): casas prontas construídas por ela,
construção no terreno do cliente e financiamento pela Caixa (Minha Casa, Minha Vida e outras).
Público: famílias saindo do aluguel e quem já tem terreno. Armadilha do setor: foto de banco
com família sorrindo e selos de "anos de mercado". A empresa é nova: nenhuma prova por volume
ou tempo (pedido do cliente). A peça da hero sai do próprio produto: a casa ao entardecer.

## Assinatura visual
- Moldura: a página é uma moldura escura (#0B0B0D, canto 24) sobre a foto da casa desfocada
  e escurecida. O desfoque sai pronto do build, sem filtro em tempo real. No celular a moldura
  some e a tela inteira é a página.
- Ritmo: placas (#141417) e seções abertas alternando: Sobre, Como trabalhamos e Depoimentos em
  placa; Serviços e Projetos abertos, com cards #1C1C1E.
- Tema: escuro único. Neutros: #0B0B0D, #141417, #171719, #1C1C1E, #242428, #2A2A2E.
- Marca: dourado #C9A35B, claro #E3C887, profundo #92703D. Degradê dourado (claro → base →
  profundo) só no botão principal, o único destaque pontual (COR-15).
- Tipografia (TIP-01, TIP-17): Cormorant Garamond nos títulos de seção e no H1, sempre com o
  trecho final em itálico dourado; todo o resto em Inter, com texto de leitura em peso 300.
- Forma (DIR-12): moldura 24, placa 20, card 16, mídia 12. Botão, menu, filtro e tag em pílula
  (DSY-50). No tablet e no celular cada raio desce um degrau.
- Profundidade: só degrau de superfície e vidro sobre foto. Sem sombra, sem contorno em card
  (FOR-01, CRD-01).
- Movimento (MOV-01, MOT-01): entrada única nas seções de fluxo (sobe 12px e aparece em 1,2s,
  cascata de 120ms, mais lenta que o padrão, a pedido); o preenchimento dourado do menu corre
  de um item ao outro (MOV-31). As cenas da rolagem estão descritas abaixo.

## A página como experiência de rolagem (scroll-craft, 09/12/2026)
Briefing, curva de sensação e ponto alto em `scrollcraft/builds/df-construcoes/BRIEF.md`.
Motor `scrollcraft.js` (fixa os palcos, publica `--sc-p`); coreografia própria no CSS e no
`main.js`. Gramática: **lote fixo**, o mesmo lugar visto no começo, no ponto alto e no fim.
- **Hero em camadas:** a casa pronta decomposta em céu, árvores, casa e frente (alfa real).
  Na rolagem a câmera avança: céu quase parado, a casa cresce a partir da base (o ponto de
  contato não se mexe), a frente passa por fora; o texto sai a 1x e o palco escurece até a
  placa seguinte. No mouse, os planos respondem ao ponteiro em proporção à distância.
- **Silêncio:** "Toda casa começa assim." numa tela quase vazia. É de propósito.
- **A obra (ponto alto e assinatura):** o mesmo lote, câmera travada, em oito quadros
  (terreno, gabarito, fundação, estrutura, cobertura, acabamento, jardim, luz acesa). Cada
  etapa sobe de baixo para cima com uma fiada dourada na frente e o nome da etapa; a luz
  acesa entra por esmaecimento. Texto da etapa e régua de cinco pontos acompanham; a régua
  leva direto a cada etapa. O céu vai do amanhecer à noite enquanto a casa sobe.
- **Serviços:** dois caminhos em colunas desiguais, foto que abre de baixo para cima.
- **Projetos:** trilho lateral guiado pela rolagem vertical.
- **Fechamento:** a porta da mesma casa, acesa; a câmera chega até ela e para. O rodapé mora
  no palco. No celular não fixa: pedido no fundo escuro, porta embaixo, rodapé no fim.
- **Menos movimento / sem JS:** nada fixa; a obra vira a sequência parada dos oito quadros
  com as cinco etapas; projetos viram rolagem horizontal nativa.
- **Celular e tablet em pé:** hero recomposto (texto no céu, casa inteira embaixo), não encolhido.
- **Até 1024px nada se move com a rolagem** (MOV-08, RSP-03 e MOT-01, obrigatórias). Hero, obra e fechamento ficam parados, como em "menos movimento"; a obra vira um trilho horizontal com encaixe, em que cada quadro leva o nome da etapa (a mão constrói a casa, não a rolagem), e projetos vira rolagem horizontal nativa. Se o aparelho gira e cruza 1025px, a página recarrega para trocar de modo. Se o cliente quiser a obra viva no celular, é preciso pedir explicitamente para desviar dessas regras.

## Serviços e depoimentos (09/12/2026)

- **Serviços, abas com palco** (BLO-05, formato "abas com prévia que troca"). Os quatro serviços têm o mesmo peso e cada um tem a sua foto da mesma casa: pronta (sala), em obra, a chave sobre a planta (financiamento) e a maquete (projeto 3D), as duas últimas geradas no Nano Banana 3 (tools/prompts/10 e 11). A foto nova sobe de baixo, como a fiada da obra. Os textos ficam sempre à vista; a linha dourada desliza até a aba ativa (MOT-07). As abas não trocam sozinhas: a regra SEC-15 é obrigatória e vale para conteúdo de leitura, então o "troca automática" do BLO-05 ficou de fora. A lista presa com mídia trocando na rolagem foi descartada porque a obra já é a única narrativa presa da página (MOT-01).
- **Depoimentos, pilha que se embaralha** (BLO-08). A carta de cima fala em serifa grande; as de trás aparecem pelas bordas, por tom de placa, sem sombra. Setas e arrasto embaralham; nada anda sozinho (SEC-15). Estrelas amarelas (COR-18). As falas e os nomes continuam provisórios (CPY-05): trocar pelos reais antes de publicar.

## Projetos e fundo (09/12/2026)

- **Projetos, grade editorial de proporções variadas** (BLO-09), no lugar do trilho preso à rolagem: a obra é a única narrativa presa da página (MOT-01). Doze colunas no desktop (a grande ao lado do título, a obra em pé, a entregue de manhã, o projeto 3D e o convite), duas no tablet, uma no celular. Sem placa: foto com etiqueta e legenda embaixo.
- **Fotos novas no mesmo mundo da página** (Nano Banana 3, tools/prompts/preambulo-projetos.txt + p1 a p4): casas de padrão médio-alto em Rio Branco, no lugar das mansões com piscina da referência. Continuam provisórias, como os nomes e bairros (CPY-05): a empresa precisa trocar pelas obras reais antes de publicar. A "Projeto 3D" foi refeita como render estilizado (vista aérea de prancha, materiais lisos, vegetação de biblioteca, sem vizinhança), para não se confundir com as fotos de obra entregue; quando houver o render real do escritório, ele entra no lugar.
- **A luz acende no mouse**: nas casas entregues, a versão noturna (p-noite.txt, alinhada pixel a pixel) aparece no hover, o mesmo gesto do fim da obra. Só existe em tela com mouse; no toque a foto noturna nem baixa.
- **Fundo lateral**: fora da moldura é o mesmo escuro de dentro (--c-backdrop = --c-bg). A foto desfocada atrás da moldura saiu, e com ela uma requisição.

## Desvios da referência por regra obrigatória
| Referência | Código | Regra |
|---|---|---|
| Sombras em placa, card, botão e moldura | removidas; profundidade por degrau de superfície | FOR-01, DSY-06 |
| Contorno de 1px em placa, card, moldura e menu | sem contorno | CRD-01, FOR-08 |
| Textos de 11 a 13,5px (sobretítulo, menu, legendas, botão) | mínimo de 14px; botão 16px | TIP-10 |
| Traço dourado depois do sobretítulo | removido (pedido anterior do cliente) | pedido, PRI-05 |
| Ícone dentro de círculo na linha do tempo | sem ícone; o ponto na régua da obra marca a etapa | ICO-01 |
| Ícone decorativo no canto dos cards de serviço | removido | PRI-04 |
| Nome de projeto, título de card e números em serifa | Inter (serifa só no título de seção) | TIP-17 |
| Filtros e botão secundário com contorno | fundo tingido da marca | COR-34 |
| Logo desenhada em SVG com texto | logo oficial (completa no desktop, monograma no celular) | pedido |
| "50+ obras", "15 anos", "Desde 2011", `foundingDate` | diferenciais sem volume nem tempo | pedido do cliente, TXT-06 |
| Reformas, gestão de obra, alto padrão como foco | casa pronta, construção no terreno, Caixa, projeto 3D | conteúdo real do negócio |
| WhatsApp, YouTube e e-mail inventados | só Instagram (únicos endereços reais) | TXT-06 |
| Janela de detalhes do projeto com área e padrão inventados | sem janela até haver dados reais | TXT-06, PRI-11 |
| Link "Ver todos os serviços" para a própria página | texto de apoio no lugar | CPY, PRI-10 |
| Linha dourada no topo do rodapé e divisórias verticais | espaço no lugar da linha | ESP-06 |
| Fontes do Google por CDN | fontes no próprio servidor (CSP sem terceiros) | SEG, PRF |

## Conteúdo provisório (não publicar assim)
Marcado com `data-provisorio` no HTML; `npm test` lista tudo.
- Fotos do hero, da obra, da porta e da sala: geradas pelo Nano Banana 3 (prompts em
  `tools/prompts/`), não são obras da DF. Fotos dos projetos e depoimentos: vieram da
  referência de design (`figma-src/juice/`).
- Nomes e locais dos 4 projetos (vieram do mockup).
- Os 3 depoimentos, nomes e fotos (vieram da referência): precisam ser reais e autorizados (CPY-05, CPS-14).
