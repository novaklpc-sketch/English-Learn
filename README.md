# English-Learn

Plano estruturado e app web para aprender inglês com foco em conversação para o trabalho, baseado em pesquisa sobre aquisição de segunda língua.

## Documentos

1. [Pesquisa](docs/01-pesquisa.md): o que as evidências dizem sobre aprender a falar inglês.
2. [Plano de estudos](docs/02-plano-de-estudos.md): diagnóstico, rotina de 1 hora por dia, fases até B2 e C1, prompts para conversar com IA.
3. [Especificação do app](docs/03-especificacao-app.md): requisitos e critérios de aceite do app.
4. [Design system](docs/04-design-system.md): cores, tipografia, componentes e regras de uso.
5. [Trilha de música](docs/05-especificacao-musica.md): listening com músicas e Spotify.

## O app

App web (PWA) que roda no navegador do celular e do computador, sem servidor próprio.

A navegação fica numa barra de abas embaixo: **Hoje**, **Conversa**, **Revisão**, **Pronúncia** e **Mais**.

| Tela | O que faz |
|---|---|
| Hoje | Tarefa da semana e sessão do dia em 5 etapas com cronômetro |
| Conversa | Role-play por voz com a IA; feedback de um erro por vez, com autocorreção antes da resposta |
| Revisão | Flashcards com revisão espaçada e caderno de erros |
| Pronúncia | 7 sons difíceis para brasileiros, pares mínimos e shadowing com comparação palavra a palavra |
| Mais > Música | Músicas do Spotify (mais ouvidas, curtidas, playlists) ou buscadas pela letra; letra sincronizada, lacunas, ditado, cantar junto e explicação de trechos com IA |
| Mais > Progresso | Minutos e revisões por semana, monólogo de 3 minutos com palavras por minuto e pausas longas |
| Mais > Trilha | As 37 tarefas das 3 fases; troca manual de fase ou tarefa |
| Mais > Diagnóstico | Nota do EF SET e gravação de 2 minutos avaliada pela IA; define a fase de entrada |
| Mais > Configurações | Chave da API, modelo, tema, voz, tempo diário, exportar, importar e apagar dados |
| Mais > Design system | Tokens e componentes do app, ao vivo |

### Estrutura do código

| Pasta | Conteúdo |
|---|---|
| `src/app/` | Rotas, estado global e ganchos |
| `src/ui/` | Design system: tokens, estilos e componentes reutilizáveis |
| `src/features/` | Uma pasta por tela |
| `src/lib/` | Lógica sem interface: IA, revisão espaçada, métricas, voz, dados |
| `src/data/` | Tarefas da trilha e sons de pronúncia |

### Requisitos

- Node.js 20 ou mais novo.
- Chrome ou Edge para falar com o microfone. Em outros navegadores, a conversa funciona digitando.
- Uma chave da API da Anthropic, criada no Claude Console (platform.claude.com), em API Keys. Cada conversa consome créditos da sua conta.

### Rodar no computador

```bash
npm install
npm run dev
```

Abra o endereço que aparece no terminal (normalmente http://localhost:5173), vá em **Config.** e cole a sua chave da API.

### Gerar a versão de produção

```bash
npm run build      # gera a pasta dist/
npm run preview    # serve dist/ em http://localhost:4173
```

A pasta `dist/` é estática e pode ser publicada em qualquer hospedagem de arquivos. O microfone só funciona em HTTPS ou em localhost.

### Publicar no GitHub Pages

O workflow `.github/workflows/pages.yml` roda os testes, gera o build e publica a cada push no branch `main`. Para ativar:

1. Em **Settings > Pages**, escolha **Source: GitHub Actions**. Em repositório privado, o Pages exige plano pago do GitHub.
2. Faça um push no `main` ou rode o workflow em **Actions > Publicar no GitHub Pages > Run workflow**.
3. O endereço fica em `https://<usuário>.github.io/English-Learn/`.

No celular, abra o endereço no Chrome e use **Adicionar à tela inicial** para instalar o app.

### Conectar o Spotify (opcional)

Precisa de Spotify Premium. Em [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), crie um app com Web API e registre como Redirect URI o endereço do app (por exemplo `https://novaklpc-sketch.github.io/English-Learn/`). Copie o Client ID para **Mais > Configurações > Spotify** e toque em **Conectar Spotify**. O passo a passo também aparece no app.

### Testes

```bash
npm test           # testes unitários (revisão espaçada, comparação de fala, métricas, conteúdo, dados)
npm run build && npm run e2e   # fluxo completo no navegador, com a API simulada
```

### Privacidade e custos

- Os dados ficam no navegador (IndexedDB). O app só conversa com a API da Anthropic, com o Spotify (se você conectar) e com o LRCLIB, de onde vêm as letras.
- As letras ficam guardadas só no aparelho, para estudo pessoal, e não entram no backup. O acesso ao Spotify também fica só no aparelho e sai com o botão Desconectar.
- A chave da API fica guardada só no navegador. O arquivo exportado não leva a chave.
- O padrão é o Claude Opus 5.5. Em Config. dá para trocar por Sonnet 5.5 ou Haiku 5.5, que custam menos.
- O reconhecimento de fala do Chrome pode enviar o áudio para o serviço de fala do Google. Isso depende do navegador, não do app.
