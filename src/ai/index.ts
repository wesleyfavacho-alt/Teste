import { config } from "../config.js";
import { AnthropicLlmProvider } from "./anthropicProvider.js";
import { OpenAiLlmProvider } from "./openaiProvider.js";
import type { LlmProvider } from "./types.js";

let cached: LlmProvider | undefined;

export function getLlmProvider(): LlmProvider {
  if (!cached) {
    cached = config.llmProvider === "openai" ? new OpenAiLlmProvider() : new AnthropicLlmProvider();
  }
  return cached;
}

export type { ParsedIntent } from "./types.js";
