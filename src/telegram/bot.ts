import { mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { Telegraf } from "telegraf";
import { getLlmProvider } from "../ai/index.js";
import { transcribeAudio } from "../ai/transcription.js";
import { config } from "../config.js";
import { handleIntent } from "../intents/handleIntent.js";
import { logger } from "../utils/logger.js";
import { getOwnerChatId, lockOwnerIfNeeded } from "./ownerLock.js";

const TMP_DIR = "data/tmp";

async function downloadFile(fileUrl: string): Promise<Buffer> {
  const response = await fetch(fileUrl);
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export function createBot(): Telegraf {
  if (!config.telegram.botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN não configurado no .env");
  }

  const bot = new Telegraf(config.telegram.botToken);

  bot.use(async (ctx, next) => {
    const chatId = ctx.chat?.id.toString();
    if (!chatId) return;

    const isStart = ctx.message && "text" in ctx.message && ctx.message.text === "/start";
    const owner = getOwnerChatId();

    if (isStart) {
      const accepted = lockOwnerIfNeeded(chatId);
      if (!accepted) {
        await ctx.reply("Este assessor já está vinculado a outra conta.");
        return;
      }
      await ctx.reply(
        "👋 Assessor pessoal conectado! Me manda uma mensagem, um áudio ou uma foto que eu organizo: " +
          "tarefas, notas, lembretes e compromissos (sincronizados com seu Google Calendar).\n\n" +
          'Experimente: "me lembra de ligar pro dentista amanhã às 10h" ou "o que eu tenho hoje?"',
      );
      return;
    }

    if (owner && owner !== chatId) {
      logger.warn({ chatId }, "Mensagem ignorada de chat não autorizado");
      return;
    }
    if (!owner) {
      await ctx.reply("Envie /start primeiro para vincular este chat ao assessor.");
      return;
    }

    await next();
  });

  bot.on("text", async (ctx) => {
    const nowIso = new Date().toISOString();
    try {
      const intent = await getLlmProvider().parseIntent(ctx.message.text, nowIso, config.timezone);
      const reply = await handleIntent(intent);
      await ctx.reply(reply);
    } catch (err) {
      logger.error({ err }, "Erro processando mensagem de texto");
      await ctx.reply("⚠️ Deu um erro ao processar sua mensagem. Tenta de novo?");
    }
  });

  bot.on("voice", async (ctx) => {
    mkdirSync(TMP_DIR, { recursive: true });
    const filePath = `${TMP_DIR}/${ctx.message.voice.file_id}.oga`;
    try {
      const fileLink = await ctx.telegram.getFileLink(ctx.message.voice.file_id);
      const buffer = await downloadFile(fileLink.toString());
      writeFileSync(filePath, buffer);

      const transcript = await transcribeAudio(filePath);
      if (!transcript) {
        await ctx.reply(
          "🎙️ Recebi o áudio, mas não consigo transcrever (configure OPENAI_API_KEY_WHISPER no .env). Pode digitar?",
        );
        return;
      }

      const nowIso = new Date().toISOString();
      const intent = await getLlmProvider().parseIntent(transcript, nowIso, config.timezone);
      const reply = await handleIntent(intent);
      await ctx.reply(`🎙️ Entendi: "${transcript}"\n\n${reply}`);
    } catch (err) {
      logger.error({ err }, "Erro processando áudio");
      await ctx.reply("⚠️ Deu um erro ao processar o áudio. Tenta de novo?");
    } finally {
      try {
        unlinkSync(filePath);
      } catch {
        // arquivo já pode não existir; ignora
      }
    }
  });

  bot.on("photo", async (ctx) => {
    try {
      const photos = ctx.message.photo;
      const largest = photos[photos.length - 1];
      const fileLink = await ctx.telegram.getFileLink(largest.file_id);
      const buffer = await downloadFile(fileLink.toString());
      const base64 = buffer.toString("base64");

      const nowIso = new Date().toISOString();
      const intent = await getLlmProvider().parseIntentFromImage(
        base64,
        "image/jpeg",
        ctx.message.caption,
        nowIso,
        config.timezone,
      );
      const reply = await handleIntent(intent);
      await ctx.reply(reply);
    } catch (err) {
      logger.error({ err }, "Erro processando foto");
      await ctx.reply("⚠️ Deu um erro ao processar a foto. Tenta de novo?");
    }
  });

  return bot;
}
