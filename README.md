# English-Learn

Plano estruturado e app web para aprender inglês com foco em conversação para o trabalho, baseado em pesquisa sobre aquisição de segunda língua.

## Documentos

1. [Pesquisa](docs/01-pesquisa.md): o que as evidências dizem sobre aprender a falar inglês.
2. [Plano de estudos](docs/02-plano-de-estudos.md): diagnóstico, rotina de 1 hora por dia, fases até B2 e C1, prompts para conversar com IA.
3. [Especificação do app](docs/03-especificacao-app.md): requisitos e critérios de aceite do app.

## O app

App web (PWA) que roda no navegador do celular e do computador, sem servidor próprio.

| Tela | O que faz |
|---|---|
| Hoje | Sessão do dia em 5 blocos com cronômetro, tarefa da semana, sequência de dias |
| Diagnóstico | Nota do EF SET + gravação de 2 minutos avaliada pela IA; define a fase de entrada |
| Conversa | Role-play por voz com a IA; feedback que pede autocorreção antes de mostrar a resposta |
| Revisão | Flashcards com revisão espaçada e caderno de erros |
| Pronúncia | 7 sons difíceis para brasileiros, pares mínimos e shadowing com comparação palavra a palavra |
| Progresso | Minutos e revisões por semana, monólogo de 3 minutos com palavras por minuto e pausas longas |
| Trilha | As 37 tarefas das 3 fases; troca manual de fase ou tarefa |
| Config. | Chave da API, modelo, voz, tempo diário, exportar, importar e apagar dados |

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

### Testes

```bash
npm test           # testes unitários (revisão espaçada, comparação de fala, métricas, conteúdo, dados)
npm run build && npm run e2e   # fluxo completo no navegador, com a API simulada
```

### Privacidade e custos

- Os dados ficam no navegador (IndexedDB). Nada vai para um servidor além das chamadas à API da Anthropic.
- A chave da API fica guardada só no navegador. O arquivo exportado não leva a chave.
- O padrão é o Claude Opus 5.5. Em Config. dá para trocar por Sonnet 5.5 ou Haiku 5.5, que custam menos.
- O reconhecimento de fala do Chrome pode enviar o áudio para o serviço de fala do Google. Isso depende do navegador, não do app.
