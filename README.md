# Meu Assessor Pessoal

Assessor pessoal via **Telegram** (texto, áudio e foto) que organiza tarefas, notas, lembretes
e compromissos, com sincronização de mão dupla com o **Google Calendar**. Sem parte financeira.

Inspirado no conceito do app "Meu Assessor", mas 100% próprio, gratuito e sem depender de
WhatsApp (evitando qualquer risco de banimento de número usado profissionalmente).

## Como funciona

Você manda uma mensagem, áudio ou foto para o seu bot no Telegram. Uma IA (Claude ou GPT, à sua
escolha) interpreta o que você quer e decide entre:

- **Tarefa** — algo a fazer, com prazo opcional
- **Nota** — uma anotação livre, sem data
- **Lembrete** — um aviso pontual (o bot te avisa automaticamente no horário certo)
- **Compromisso** — cria um evento direto no seu Google Calendar
- **Consulta** — "o que tenho hoje?", "minhas tarefas pendentes", "minhas notas"...

Tudo fica salvo em um banco SQLite local (`data/assessor.db`), pronto para no futuro alimentar
um painel/dashboard visual.

## Pré-requisitos

- Node.js 20+
- Uma conta no Telegram
- Chave de API da Anthropic e/ou da OpenAI
- (Opcional, para a agenda) Projeto no Google Cloud com a Calendar API ativada

## 1. Instalar dependências

```bash
npm install
cp .env.example .env
```

## 2. Criar o bot no Telegram

1. Abra o Telegram e converse com **[@BotFather](https://t.me/BotFather)**
2. Envie `/newbot` e siga as instruções (nome + username terminando em `bot`)
3. Copie o token gerado e cole em `TELEGRAM_BOT_TOKEN` no `.env`

## 3. Configurar a IA

Escolha o provedor em `LLM_PROVIDER` (`anthropic` ou `openai`) e preencha a respectiva chave:

```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

Para transcrever **áudios**, hoje só existe via Whisper da OpenAI. Se você só usa Claude, ainda
assim pode preencher `OPENAI_API_KEY_WHISPER` apenas para transcrição (ou deixar em branco — o
bot vai te avisar para digitar em vez de mandar áudio).

## 4. Conectar o Google Calendar (opcional, mas recomendado)

1. Acesse [console.cloud.google.com](https://console.cloud.google.com/), crie um projeto
2. Ative a **Google Calendar API**
3. Em "Credenciais", crie um **OAuth client ID** do tipo **Desktop app**
4. Copie `Client ID` e `Client Secret` para `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no `.env`
5. Rode o fluxo de autorização único:

```bash
npm run auth:google
```

Abra a URL impressa no terminal, autorize o acesso e pronto — o token fica salvo em
`data/google-token.json` (nunca versionado).

## 5. Rodar o assessor

```bash
npm run dev     # desenvolvimento (recarrega ao salvar)
# ou
npm run build && npm start   # produção
```

No Telegram, abra a conversa com seu bot e envie `/start`. O **primeiro chat** que enviar
`/start` fica travado como o único autorizado a usar o bot — qualquer outra pessoa que
encontrar o bot é ignorada.

## Exemplos de uso

- "Me lembra de ligar pro dentista amanhã às 10h"
- "Reunião com o Carlos sexta às 15h na sala 2"
- "Anota: senha do roteador fica colada embaixo do modem"
- "Preciso renovar a CNH até dia 20"
- "O que eu tenho hoje?"
- "Minhas tarefas pendentes"
- Mandar um áudio contando o compromisso, ou uma foto de um convite/documento

## Arquitetura

```
src/
  ai/            # Abstração de IA (Anthropic/OpenAI) + transcrição de áudio (Whisper)
  calendar/      # OAuth2 e integração com Google Calendar
  db/            # SQLite (better-sqlite3) + repositórios (tasks, notes, reminders)
  intents/       # Roteador que executa a ação a partir da intenção interpretada
  scheduler/     # Cron que dispara lembretes na hora certa
  telegram/      # Bot (Telegraf): texto, áudio, foto, trava de dono
  scripts/       # Setup único de OAuth do Google
```

Trocar de provedor de IA é só mudar `LLM_PROVIDER` no `.env` — a interface `LlmProvider` em
`src/ai/types.ts` mantém os dois adaptadores intercambiáveis.

## Privacidade e limites

- Uso pessoal e local: os dados ficam no seu SQLite, não em nenhum servidor de terceiros
  (além das chamadas às APIs de IA/Google necessárias para interpretar e sincronizar).
- Sem parte financeira: o assessor não lida com contas, cartões ou Open Finance.
- O bot só responde ao chat que enviou `/start` primeiro.
