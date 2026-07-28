import "dotenv/config";

function optional(name: string): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

function required(name: string): string {
  const value = optional(name);
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

export type LlmProvider = "anthropic" | "openai";

export const config = {
  llmProvider: (optional("LLM_PROVIDER") ?? "anthropic") as LlmProvider,
  anthropic: {
    apiKey: optional("ANTHROPIC_API_KEY"),
    model: optional("ANTHROPIC_MODEL") ?? "claude-sonnet-4-5",
  },
  openai: {
    apiKey: optional("OPENAI_API_KEY"),
    model: optional("OPENAI_MODEL") ?? "gpt-4o-mini",
  },
  whisperApiKey: optional("OPENAI_API_KEY_WHISPER") ?? optional("OPENAI_API_KEY"),
  google: {
    clientId: optional("GOOGLE_CLIENT_ID"),
    clientSecret: optional("GOOGLE_CLIENT_SECRET"),
    redirectUri: optional("GOOGLE_REDIRECT_URI") ?? "http://localhost:53682/oauth2callback",
  },
  telegram: {
    botToken: optional("TELEGRAM_BOT_TOKEN"),
    ownerChatId: optional("TELEGRAM_OWNER_CHAT_ID"),
  },
  timezone: optional("TIMEZONE") ?? "America/Sao_Paulo",
};

export function assertLlmConfigured(): void {
  if (config.llmProvider === "anthropic" && !config.anthropic.apiKey) {
    throw new Error("LLM_PROVIDER=anthropic mas ANTHROPIC_API_KEY não está definida no .env");
  }
  if (config.llmProvider === "openai" && !config.openai.apiKey) {
    throw new Error("LLM_PROVIDER=openai mas OPENAI_API_KEY não está definida no .env");
  }
}

export { required };
