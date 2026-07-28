import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { buildImageInstruction, buildSystemPrompt } from "./prompt.js";
import { parseIntentResponse } from "./parseResponse.js";
import type { LlmProvider, ParsedIntent } from "./types.js";

export class AnthropicLlmProvider implements LlmProvider {
  private client: Anthropic;

  constructor() {
    if (!config.anthropic.apiKey) {
      throw new Error("ANTHROPIC_API_KEY não configurada");
    }
    this.client = new Anthropic({ apiKey: config.anthropic.apiKey });
  }

  async parseIntent(message: string, nowIso: string, timezone: string): Promise<ParsedIntent> {
    const response = await this.client.messages.create({
      model: config.anthropic.model,
      max_tokens: 500,
      system: buildSystemPrompt(nowIso, timezone),
      messages: [{ role: "user", content: message }],
    });

    const textBlock = response.content.find((block) => block.type === "text");
    const raw = textBlock && textBlock.type === "text" ? textBlock.text : "";
    return parseIntentResponse(raw, message);
  }

  async parseIntentFromImage(
    imageBase64: string,
    mimeType: string,
    caption: string | undefined,
    nowIso: string,
    timezone: string,
  ): Promise<ParsedIntent> {
    const response = await this.client.messages.create({
      model: config.anthropic.model,
      max_tokens: 500,
      system: buildSystemPrompt(nowIso, timezone),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
                data: imageBase64,
              },
            },
            { type: "text", text: buildImageInstruction(caption) },
          ],
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === "text");
    const raw = textBlock && textBlock.type === "text" ? textBlock.text : "";
    return parseIntentResponse(raw, caption ?? "(foto)");
  }
}
