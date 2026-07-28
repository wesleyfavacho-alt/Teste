import OpenAI from "openai";
import { config } from "../config.js";
import { buildImageInstruction, buildSystemPrompt } from "./prompt.js";
import { parseIntentResponse } from "./parseResponse.js";
import type { LlmProvider, ParsedIntent } from "./types.js";

export class OpenAiLlmProvider implements LlmProvider {
  private client: OpenAI;

  constructor() {
    if (!config.openai.apiKey) {
      throw new Error("OPENAI_API_KEY não configurada");
    }
    this.client = new OpenAI({ apiKey: config.openai.apiKey });
  }

  async parseIntent(message: string, nowIso: string, timezone: string): Promise<ParsedIntent> {
    const response = await this.client.chat.completions.create({
      model: config.openai.model,
      messages: [
        { role: "system", content: buildSystemPrompt(nowIso, timezone) },
        { role: "user", content: message },
      ],
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? "";
    return parseIntentResponse(raw, message);
  }

  async parseIntentFromImage(
    imageBase64: string,
    mimeType: string,
    caption: string | undefined,
    nowIso: string,
    timezone: string,
  ): Promise<ParsedIntent> {
    const response = await this.client.chat.completions.create({
      model: config.openai.model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(nowIso, timezone) },
        {
          role: "user",
          content: [
            { type: "text", text: buildImageInstruction(caption) },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
          ],
        },
      ],
    });

    const raw = response.choices[0]?.message?.content ?? "";
    return parseIntentResponse(raw, caption ?? "(foto)");
  }
}
