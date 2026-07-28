import { createReadStream } from "node:fs";
import OpenAI from "openai";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";

let client: OpenAI | undefined;

function getClient(): OpenAI | undefined {
  if (!config.whisperApiKey) return undefined;
  if (!client) client = new OpenAI({ apiKey: config.whisperApiKey });
  return client;
}

/**
 * Transcreve um áudio (ogg/opus do Telegram) usando Whisper da OpenAI.
 * Retorna null se nenhuma chave de transcrição estiver configurada.
 */
export async function transcribeAudio(filePath: string): Promise<string | null> {
  const openai = getClient();
  if (!openai) return null;

  try {
    const result = await openai.audio.transcriptions.create({
      file: createReadStream(filePath),
      model: "whisper-1",
      language: "pt",
    });
    return result.text;
  } catch (err) {
    logger.error({ err }, "Falha ao transcrever áudio");
    return null;
  }
}
