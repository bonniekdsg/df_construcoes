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
- Movimento (MOV-01, MOT-01): entrada única (sobe 12px e aparece em 1,2s, cascata de 120ms,
  mais lenta que o padrão, a pedido); a foto do hero assenta (zoom 1,06 → 1); o preenchimento
  dourado do menu e dos filtros corre de um item ao outro (MOV-31); o trilho de "Como
  trabalhamos" acende com a rolagem (PRI-06); a foto da chamada final desliza 48px com a
  rolagem (CSS scroll-driven, só onde o navegador suporta e sem "menos movimento").

## Desvios da referência por regra obrigatória
| Referência | Código | Regra |
|---|---|---|
| Sombras em placa, card, botão e moldura | removidas; profundidade por degrau de superfície | FOR-01, DSY-06 |
| Contorno de 1px em placa, card, moldura e menu | sem contorno | CRD-01, FOR-08 |
| Textos de 11 a 13,5px (sobretítulo, menu, legendas, botão) | mínimo de 14px; botão 16px | TIP-10 |
| Traço dourado depois do sobretítulo | removido (pedido anterior do cliente) | pedido, PRI-05 |
| Ícone dentro de círculo na linha do tempo | ícone solto; o ponto no trilho marca a etapa | ICO-01 |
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
- Fotos: vieram da referência de design (`figma-src/juice/`), não são obras da DF.
- Nomes e locais dos 4 projetos (vieram do mockup).
- Os 3 depoimentos, nomes e fotos (vieram da referência): precisam ser reais e autorizados (CPY-05, CPS-14).
