# Especificação: trilha de listening com música

**Status:** implementado. O teste com o Spotify real no iPhone depende do app criado no painel do Spotify (seção 5).
**Objetivo:** praticar escuta com músicas que você escolhe, inclusive do seu Spotify, com exercícios sincronizados à letra.

## 1. Fatos verificados que orientam o desenho

| Tema | O que vale hoje | Fonte |
|---|---|---|
| Modo de desenvolvimento do Spotify | O dono do app precisa ter Premium; até 5 usuários autorizados | [Spotify, guia de fevereiro de 2026](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide), [TechCrunch](https://techcrunch.com/2026/02/06/spotify-changes-developer-mode-api-to-require-premium-accounts-limits-test-users/) |
| Dados disponíveis | Continuam: suas mais ouvidas (`/me/top/tracks`), curtidas (`/me/tracks`), suas playlists (`/me/playlists` e `/playlists/{id}/items`), busca (máximo de 10 resultados), música atual e controles do player | Spotify, guia de fevereiro de 2026 |
| Dados removidos | Playlists de outras pessoas sem conteúdo, `GET /tracks` em lote, mais tocadas de artista, campo de popularidade | Spotify, guia de fevereiro de 2026 |
| Login em app web | Fluxo PKCE, sem segredo no app; endereço de retorno em HTTPS registrado exatamente | [Spotify, Redirect URIs](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri) |
| Cotas | Contadas por conta de desenvolvedor; excesso responde 429 `QUOTA_EXCEEDED` | [Spotify, julho de 2026](https://developer.spotify.com/documentation/web-api/references/changes/july-2026) |
| Letras | LRCLIB: gratuito, sem chave, chamável do navegador (testei: `access-control-allow-origin: *`), letras com tempo por verso; pede identificação do cliente (`Lrclib-Client`) e limita a cerca de 45 pedidos por minuto | [LRCLIB, documentação da API](https://lrclib.net/docs) |

**Não verificado:** se o controle do app do Spotify no iPhone continua respondendo com o app em segundo plano; se o dono do app precisa se adicionar à lista de usuários autorizados; os números da cota do nível pessoal. A documentação do LRCLIB não declara licença para as letras.

## 2. Decisões de desenho

1. **O áudio toca no app do Spotify**, e o English-Learn controla pela API (tocar, pausar, voltar ao verso). Assim não depende do player dentro do navegador, que tem relatos de falha no Safari do iPhone.
2. **Spotify é opcional.** Sem ele, você adiciona a música à mão (artista e título), ouve onde quiser e faz os exercícios sem sincronia automática.
3. **Letras ficam só no seu aparelho.** Buscadas na hora para estudo pessoal, guardadas em cache local, fora do backup exportado e fora do repositório. A IA recebe no máximo 2 versos por pedido.

## 3. Requisitos

### M1. Conexão com o Spotify
Você cola o Client ID do seu app do Spotify em Configurações e entra com o login oficial. O app pede só as permissões necessárias: mais ouvidas, curtidas, playlists privadas, estado e controle do player.
**Aceite:** depois do login, o app volta sozinho e mostra o seu nome; o acesso se renova sem pedir login de novo; **Desconectar** apaga o acesso do aparelho.

### M2. Escolher músicas
Tela **Música** com 5 origens: Mais ouvidas (último mês e últimos 6 meses), Curtidas, Minhas playlists, Buscar e Adicionar à mão.
**Aceite:** cada origem lista título, artista e capa; tocar numa música abre a prática dela; Adicionar à mão funciona sem Spotify.

### M3. Letra sincronizada
O app busca a letra pelo artista, título, álbum e duração, e cai para a busca geral se não achar. Usa a versão com tempo por verso quando existe.
**Aceite:**
- a letra aparece em verso por verso, com a fonte de inglês;
- uma música instrumental ou sem letra mostra um aviso e sugere outra;
- os pedidos saem um de cada vez e com o cabeçalho de identificação;
- a letra não aparece no JSON exportado.

### M4. Player sincronizado
Com o Spotify aberto no celular, o app toca, pausa, volta 5 segundos e repete o verso atual. O verso que está tocando fica destacado.
**Aceite:**
- o destaque acompanha a música com diferença máxima de 1 segundo, num teste com dados simulados;
- sem aparelho ativo, o app explica como abrir o Spotify e tocar algo;
- sem Spotify, mostra um link para ouvir no YouTube.

### M5. Exercício de lacunas
O app esconde palavras da letra conforme a sua fase: na fase 1, 1 palavra de conteúdo por verso; na fase 2, 2 palavras, incluindo as curtas; na fase 3, 3 palavras, incluindo partículas de phrasal verbs e reduções como *gonna*. Com o Spotify, a música pausa no fim de cada verso para você completar.
**Aceite:**
- a mesma música e a mesma fase geram sempre as mesmas lacunas;
- maiúsculas e pontuação não contam como erro;
- no fim aparecem os acertos e as palavras erradas.

### M6. Ditado de verso
O app toca um verso, e você escreve o verso inteiro.
**Aceite:** a comparação palavra a palavra marca o que faltou e o que sobrou, como na tela de Pronúncia.

### M7. Cantar junto
Você canta o verso com o microfone, e o app compara com a letra.
**Aceite:** mostra a porcentagem de palavras reconhecidas e as que faltaram.

### M8. Explicar trecho com IA
Você seleciona até 2 versos, e o Claude explica em português as gírias, os phrasal verbs, as reduções de pronúncia e o sentido do trecho. Cada expressão pode virar cartão de revisão.
**Aceite:** o pedido à IA leva só os versos selecionados; o cartão criado aparece no Caderno de erros.

### M9. Progresso da música
O app guarda por música a data, o exercício e a porcentagem de acertos. A prática conta como minutos da etapa **Ouvir** da sessão do dia.
**Aceite:** a música aparece em **Praticadas recentemente** com o último resultado; o tempo de prática entra no total da sessão.

### M10. Integração e qualidade
**Música** fica dentro de **Mais**, e a etapa Ouvir da tela Hoje abre essa tela. Tudo usa os componentes do design system.
**Aceite:**
- testes unitários do leitor de letras sincronizadas, da escolha das lacunas e do login (troca e renovação do acesso);
- teste de fluxo no navegador com o Spotify e o LRCLIB simulados;
- nenhuma tela com rolagem lateral em 360 px;
- contraste AA mantido.

## 4. Fora do escopo

- Tocar o áudio dentro do app pelo player do Spotify no navegador.
- Tradução completa da letra (a IA explica só trechos).
- Uso por mais de 5 pessoas (limite do modo de desenvolvimento do Spotify).
- Vídeos do YouTube embutidos no app.

## 5. O que você precisa fazer (uma vez, cerca de 5 minutos)

1. Em [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), criar um app com a sua conta Premium e marcar **Web API**.
2. Em **Redirect URIs**, registrar `https://novaklpc-sketch.github.io/English-Learn/`.
3. Copiar o **Client ID** e colar em Configurações do English-Learn.
4. Se o Spotify pedir, adicionar o seu próprio e-mail em **User Management**.

## 6. Etapas de construção

1. Login PKCE, Client ID em Configurações e cliente da API do Spotify (M1).
2. Tela Música com as 5 origens (M2).
3. Leitor de letras do LRCLIB e cache local (M3).
4. Player sincronizado (M4).
5. Exercícios de lacunas, ditado e cantar junto (M5 a M7).
6. Explicação com IA e cartões (M8).
7. Progresso, integração com a tela Hoje e testes (M9, M10).
8. Documentação, PR, merge e publicação, e então o teste no seu iPhone com o seu Spotify.
