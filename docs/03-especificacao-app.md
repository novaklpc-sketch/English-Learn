# Especificação do app English-Learn (MVP)

**Status:** MVP implementado. Instruções de uso no `README.md`.
**Objetivo:** transformar o plano de `02-plano-de-estudos.md` em prática diária guiada, com conversa por voz com IA e correção no estilo que a pesquisa indica como mais eficaz.

## 1. Decisões técnicas propostas

| Tema | Proposta | Motivo |
|---|---|---|
| Plataforma | App web (PWA) que funciona no navegador do celular e do computador | Um código só, instalável na tela inicial |
| Stack | Vite, React e TypeScript | Leve, sem servidor próprio |
| Voz | Web Speech API do navegador (reconhecimento e síntese de fala) | Gratuita; funciona melhor no Chrome e no Edge |
| IA | API da Anthropic (Claude), chamada direto do navegador com chave do próprio usuário | Sem servidor nem custo fixo de hospedagem de backend |
| Dados | Armazenamento local do navegador (IndexedDB), com exportação e importação em JSON | Privacidade e zero infraestrutura |
| Hospedagem | Estática (GitHub Pages ou Vercel) | Gratuita para uso pessoal |

**Ressalvas:**
- A chave da API fica guardada no navegador. Serve para uso pessoal; para distribuir a outras pessoas, seria preciso um backend.
- O reconhecimento de fala do navegador erra mais com sotaque forte e não avalia pronúncia de forma fina. A avaliação de pronúncia do MVP é aproximada (compara a transcrição com o texto esperado).
- Cada conversa consome créditos da API, cobrados pela Anthropic na conta do usuário.

## 2. Requisitos

### R1. Diagnóstico inicial
O app conduz a semana 0: link para o EF SET, campo para a nota, gravação de 2 minutos de fala com transcrição e estimativa CEFR da fala feita pela IA.
**Aceite:** ao final, o perfil mostra nível de compreensão, nível de fala, nível de entrada (o menor) e fase atribuída.

### R2. Sessão diária guiada
A tela inicial mostra a sessão do dia em 5 blocos (input, conversa, pronúncia, revisão, caderno de erros), com cronômetro por bloco e tempo total de 60 minutos ajustável.
**Aceite:** é possível iniciar, pausar, pular e concluir cada bloco; a sessão concluída fica registrada com a data e os minutos.

### R3. Conversa por voz com IA
Role-play da tarefa da semana. O usuário fala, o app transcreve, a IA responde em texto e em voz. Também aceita digitação.
**Aceite:**
- Uma conversa completa de pelo menos 10 trocas funciona no Chrome do computador e do Android.
- A IA mantém o personagem, fala em turnos curtos e não corrige durante a conversa.
- O nível do usuário ajusta vocabulário e velocidade da voz.

### R4. Correção que pede autocorreção
Ao tocar em "Feedback", a IA aponta os 3 erros principais. Para cada um, mostra o que o usuário disse e pede que ele tente corrigir antes de revelar a forma correta. Depois, sugere 3 expressões mais naturais e um ponto forte.
**Aceite:** a forma correta só aparece depois da tentativa do usuário (ou de ele tocar em "Mostrar resposta").

### R5. Caderno de erros e flashcards com revisão espaçada
Cada erro corrigido vira, com um toque, um cartão (frente: frase com erro ou contexto; verso: forma correta). A revisão usa intervalos crescentes conforme a resposta (de novo, difícil, bom, fácil).
**Aceite:** o cartão criado hoje volta no dia seguinte; um cartão marcado "bom" duas vezes seguidas tem intervalo maior que o anterior; a fila mostra quantos cartões vencem hoje.

### R6. Trilha de tarefas por fase
As tarefas semanais das fases 1, 2 e 3 do plano já vêm cadastradas, com cenário, papel da IA e 10 expressões úteis. A semana avança sozinha e pode ser trocada manualmente.
**Aceite:** as três fases e todas as tarefas listadas no plano aparecem no app; mudar de fase muda as tarefas e o nível passado à IA.

### R7. Pronúncia e shadowing
O app toca uma frase (voz sintetizada), o usuário repete, o app transcreve e destaca as palavras que não bateram. Traz o "som da semana" com pares mínimos para os 7 pontos de pronúncia do plano.
**Aceite:** a comparação destaca palavras diferentes entre o texto esperado e a transcrição; os 7 sons têm pelo menos 10 palavras e 3 frases cada.

### R8. Progresso
Painel com sequência de dias, minutos por semana, cartões revisados e o monólogo semanal de 3 minutos, com palavras por minuto e pausas longas calculadas pela transcrição.
**Aceite:** o painel mostra as últimas 8 semanas; o monólogo novo aparece ao lado do anterior para comparação.

### R9. Configuração, privacidade e dados
Tela para chave da API, modelo, voz e tempo diário. Botões para exportar e importar todos os dados em JSON e para apagar tudo.
**Aceite:** exportar, apagar e importar devolve o mesmo estado (a chave da API não vai para o arquivo exportado, por segurança); nenhum dado sai do navegador além das chamadas à API de IA.

### R10. Interface
Interface em português do Brasil, conteúdo de prática em inglês, layout que funciona em tela de celular (a partir de 360 px de largura).
**Aceite:** todas as telas funcionam sem rolagem horizontal em 360 px.

## 3. Fora do escopo do MVP

- Login, contas e sincronização entre aparelhos.
- Backend próprio ou distribuição para outras pessoas.
- Avaliação fonética detalhada (análise de áudio por fonema).
- Conexão com tutores humanos e pagamentos.
- Funcionamento completo no Safari e no Firefox (a Web Speech API tem suporte parcial nesses navegadores).

## 4. Critérios de pronto do MVP

1. Os 10 requisitos atendem aos critérios de aceite acima.
2. Build de produção sem erros e testes automatizados da lógica de revisão espaçada, da comparação de transcrição e das métricas do monólogo.
3. Fluxo real testado no navegador (Playwright): diagnóstico, sessão diária, conversa com resposta simulada da IA, feedback, criação e revisão de cartão.
4. README com instruções de instalação, configuração da chave e uso.

## 5. Etapas de construção

1. Estrutura do projeto, rotas, armazenamento local e configurações (R9, R10).
2. Trilha de tarefas, sessão diária e progresso básico (R2, R6, R8).
3. Conversa por voz e feedback com autocorreção (R3, R4).
4. Caderno de erros e revisão espaçada (R5).
5. Diagnóstico e pronúncia (R1, R7).
6. Testes, verificação no navegador e README.
