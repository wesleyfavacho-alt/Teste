import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { config } from "../config.js";

const OWNER_FILE = "data/owner-chat-id.txt";

let ownerChatId: string | null = config.telegram.ownerChatId ?? null;

if (!ownerChatId && existsSync(OWNER_FILE)) {
  ownerChatId = readFileSync(OWNER_FILE, "utf-8").trim() || null;
}

export function getOwnerChatId(): string | null {
  return ownerChatId;
}

/** Trava o bot no primeiro chat que enviar /start, caso nenhum dono já esteja definido. */
export function lockOwnerIfNeeded(chatId: string): boolean {
  if (ownerChatId) return ownerChatId === chatId;
  ownerChatId = chatId;
  mkdirSync("data", { recursive: true });
  writeFileSync(OWNER_FILE, chatId);
  return true;
}
