# Ficha de direção de arte — DF Construções (DIR-01)

Origem: arquivo Figma "DF Construções - Landing Page" (`4CvZl29sJZWLmN2zKJjb6V`),
frames `Landing / Desktop` (10:41) e `Landing / Mobile` (19:354), aprovados pelo cliente.
A identidade do Figma vira a direção. A trava do Livro de Regras vale inteira (DIR-02):
onde o Figma conflita com uma regra obrigatória, vale a regra, e o desvio está listado abaixo.

## Mercado (DIR-21, DIR-04)
Construtora residencial nova em Rio Branco (AC): casas prontas construídas por ela,
construção no terreno do cliente e financiamento pela Caixa (Minha Casa, Minha Vida e outras).
Público: famílias saindo do aluguel e quem já tem terreno. Armadilha do setor: foto de banco
com família sorrindo e selos de "anos de mercado". A empresa é nova: nenhuma prova por volume
ou tempo (pedido do cliente). A peça da hero sai do próprio produto: a casa ao entardecer.

## Assinatura visual
- Tema: escuro único (sem tema claro). Neutros frios do Figma: #0B0B0D, #141417, #1A1A1E, #222227, #2A2A2F.
- Marca: dourado #C9A35B (acento, ícones, botão principal), tom de hover #E3C887, tom pressionado #B77A29.
  O degradê dourado fica só na logo (COR-15).
- Tipografia (TIP-01, TIP-17): Playfair Display Regular nos títulos de seção, sempre com o trecho
  final em itálico dourado, como no H1. Todo o resto em Inter.
- Forma (DIR-12): família 20. Bloco e card 20, mídia 12 (8 de recuo), filtro 12, botão e chip pílula.
  No celular cada raio desce um degrau (16 / 8).
- Profundidade: só degrau de superfície. Sem sombra, sem brilho, sem contorno em card (FOR-01, CRD-01).
- Movimento (MOV-01, MOT-01): entrada única (sobe 12px e aparece, 800ms, cascata de 70ms);
  assinatura da primeira dobra: a foto da casa assenta (zoom 1,06 → 1) sem nascer invisível;
  microinteração: o destaque do menu e dos filtros corre de um item ao outro (MOV-31).

## Desvios do Figma por regra obrigatória
| Figma | Código | Regra |
|---|---|---|
| H1 "Construindo qualidade e realizando sonhos." em 3 linhas | "Sua casa pronta para morar ou feita no seu terreno." em 2 linhas; o slogan vai para o rodapé | HER-05, CPS-01, CPY-01, CPS-03 |
| Card Shadow, Gold Glow | removidos | FOR-01, DSY-06 |
| Cards com borda sutil | cards por degrau de superfície | CRD-01, FOR-08 |
| Textos de 12 e 13px (overline, legenda, tag) | 14px | TIP-10 |
| Botão de 15px, número em SemiBold 36 | botão 16px; números em peso 400 | ESP-10, TIP-03 |
| Botão "Ver projetos" com contorno | botão tonal (fundo tingido) | COR-34 |
| Filtros em pílula | canto 12 (agem na própria tela) | DSY-50 |
| Tag no canto inferior esquerdo da foto | canto superior direito, com ícone | CRD-05, CTL-11 |
| Ícones dentro de círculo na timeline | ícone solto | ICO-01 |
| Nome do projeto em Playfair | Inter (só o título de seção usa serifa) | TIP-17 |
| Linhas divisórias verticais (Sobre, rodapé, CTA) | espaço no lugar da linha | ESP-06, LST-01, PRI-04 |
| Botão no header e no hero ao mesmo tempo | botão do header só aparece fora do hero e do contato | TXT-08, HER-04 |
| Botão "Solicitar orçamento" dentro de Serviços | removido (um CTA por área de visão) | TXT-08, COR-13 |
| Assinatura "Do projeto às chaves" | removida (repetia o texto de apoio) | TXT-07, PRI-04 |
| Depoimento com estrelas sob o nome | estrelas e citação em cima, autor embaixo | CRD-19, CRD-20 |
| Exclamação no depoimento | ponto final | CPY-03 |
| YouTube e WhatsApp no rodapé | só Instagram (únicos endereços reais) | TXT-06 |

## Conteúdo provisório (não publicar assim)
Marcado com `data-provisorio` no HTML; `npm test` lista tudo.
- Fotos: recortes do mockup, em baixa resolução.
- Nomes e locais dos 4 projetos (vieram do mockup).
- Os 3 depoimentos, nomes e fotos (vieram da referência): precisam ser reais e autorizados (CPY-05, CPS-14).
