# Design system do English-Learn

Guia de cores, tipografia, espaçamento e componentes do app. A tela **Mais > Design system** (`#/design`) mostra tudo ao vivo, no tema atual.

## Princípios

1. **Duas fontes com papéis fixos.** Tudo o que é inglês para praticar usa a serifa Newsreader. A interface em português usa a Atkinson Hyperlegible Next, desenhada para leitura fácil. O componente `<En>` aplica a fonte certa e marca o texto com `lang="en"`.
2. **Cada cor tem um papel e só um.** Azul é ação, verde é certo, âmbar é dica, vermelho é erro. Uma cor de estado nunca serve de enfeite.
3. **Tocar com o polegar.** Alvo mínimo de 44 px, ações principais embaixo e barra de abas fixa.
4. **O microfone é o destaque.** Ele é o único elemento grande e animado; o resto fica discreto.
5. **Contraste AA nos dois modos.** Todo texto sobre fundo passa de 4,5:1, e as barras de gráfico passam de 3:1.

## Arquivos

| Arquivo | O que tem |
|---|---|
| `src/ui/tokens.css` | Fontes, escalas e cores dos modos claro e escuro |
| `src/ui/base.css` | Reset, foco visível, movimento reduzido |
| `src/ui/components.css` | Estilo dos componentes reutilizáveis |
| `src/ui/primitives.tsx` | Componentes React (botão, card, aviso, campo etc.) |
| `src/ui/Icon.tsx` | Ícones em SVG, traço de 1,8 px, grade de 24 px |
| `src/ui/MicButton.tsx`, `SayButton.tsx`, `TabBar.tsx` | Microfone, botão de ouvir e barra de abas |
| `src/features/features.css` | Estilos próprios de cada tela |

## Cores

| Token | Papel | Claro | Escuro |
|---|---|---|---|
| `--bg` | Fundo da tela | `#f3f6fa` | `#0d1624` |
| `--surface` | Cards e listas | `#ffffff` | `#152236` |
| `--surface-2` | Selos, trilhos, estatísticas | `#e9eef5` | `#1e2d44` |
| `--line` | Bordas e divisórias | `#d8e0ea` | `#2a3b55` |
| `--text` | Texto principal | `#13233a` | `#e7edf6` |
| `--text-2` | Legendas e descrições | `#55657c` | `#9daac0` |
| `--brand` | Identidade | `#1f4e79` | `#8db6e8` |
| `--action` | Botões, links, aba ativa | `#2759b8` | `#6e9bef` |
| `--correct` | Acerto e etapa concluída | `#1d7a50` | `#5cc896` |
| `--hint` | Dicas de autocorreção | `#8a5a00` | `#f0c060` |
| `--danger` | Erros e ações destrutivas | `#b3261e` | `#f2847c` |
| `--chart` | Barras dos gráficos | `#257de0` | `#338ced` |

Cada cor de estado tem uma versão suave para fundo (`--action-soft`, `--correct-soft`, `--hint-soft`, `--danger-soft`).

**Contraste medido (WCAG):** o menor valor de texto é 4,62:1 (verde sobre fundo verde no modo claro). As barras de gráfico ficam em 4,13:1 no claro e 4,65:1 no escuro.

**Tema:** o modo escuro segue o sistema. Em Configurações dá para fixar Claro ou Escuro; a escolha vale desde a primeira pintura da tela.

## Tipografia

| Uso | Tamanho | Peso | Fonte |
|---|---|---|---|
| Título da tela | 32 px | 700 | Atkinson |
| Título de seção | 19 px | 700 | Atkinson |
| Corpo | 16 px | 400 | Atkinson |
| Apoio | 14 px | 400 | Atkinson |
| Legenda | 12 px | 400 | Atkinson |
| Inglês praticado | 19 px (16 px na versão `sm`) | 400 | Newsreader |

As duas fontes são variáveis, ficam dentro do app (funcionam sem internet) e usam a licença SIL Open Font License 1.1. As licenças estão em `public/fonts/`.

## Espaçamento, raios e movimento

- **Espaçamento:** base 4, com os passos 4, 8, 12, 16, 24, 32 e 48 px (`--space-1` a `--space-7`).
- **Raios por hierarquia:** 8 px em elementos pequenos, 14 px em campos e avisos, 22 px em cards e pílula em botões e selos.
- **Movimento:** 120 ms para resposta ao toque e 200 ms para abrir e fechar. A única animação contínua é o pulso do microfone gravando. Com "reduzir movimento" ligado no sistema, as animações param.

## Componentes

| Componente | Quando usar |
|---|---|
| `Button` / `LinkButton` | `primary` para a ação principal da tela (uma por card), `secondary` para ações de apoio, `quiet` para ações leves, `danger` para apagar |
| `IconButton` | Ação só com ícone; sempre com rótulo acessível |
| `Card` | Agrupa um assunto. `flat` para conteúdo secundário, `accent` para o item atual |
| `CardHead` | Título do card com informação curta à direita |
| `En` | Todo texto em inglês praticado |
| `LargeTitle` | Título das telas das abas |
| `TopBar` | Título das telas internas, com voltar e uma ação |
| `Callout` | `hint` para dica, `correct` para acerto, `error` para erro, `info` para orientação |
| `Field` | Rótulo, campo e texto de ajuda. Campos de inglês recebem a classe `en` |
| `Segmented` | Troca entre 2 ou 3 visões da mesma tela |
| `ListGroup` / `ListItem` | Menus e listas de navegação |
| `Stat` | Um número com legenda |
| `Segments` | Progresso em etapas de pesos diferentes |
| `Chip` | Selo informativo curto |
| `Disclosure` | Conteúdo opcional recolhido |
| `MicButton` | `lg` como ação principal de fala; `inline` dentro de cards |
| `TabBar` | Navegação principal: Hoje, Conversa, Revisão, Pronúncia e Mais |

## Navegação

A barra de abas fica sempre visível embaixo e respeita a área segura do iPhone. Progresso, Trilha, Diagnóstico, Configurações e Design system ficam dentro de **Mais**; nessas telas a aba Mais continua marcada e o botão de voltar leva de volta a ela.

## Escrita na interface

- Português do Brasil, frases curtas, voz ativa e verbo no botão ("Criar cartão", "Começar conversa").
- O nome de uma ação se mantém no fluxo inteiro.
- Erros dizem o que aconteceu e como resolver, sem pedir desculpas.
- Tela vazia convida a agir ("Faça uma conversa e peça o feedback para criar os primeiros cartões").
