import { Credentials, OAuth2Client } from "google-auth-library";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { config } from "../config.js";

const TOKEN_PATH = "data/google-token.json";
export const CALENDAR_SCOPES = ["https://www.googleapis.com/auth/calendar"];

export function createOAuthClient(): OAuth2Client {
  if (!config.google.clientId || !config.google.clientSecret) {
    throw new Error(
      "GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET não configurados no .env. Veja o README para criar as credenciais.",
    );
  }
  return new OAuth2Client(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri,
  );
}

export function loadStoredTokens(): Credentials | null {
  if (!existsSync(TOKEN_PATH)) return null;
  return JSON.parse(readFileSync(TOKEN_PATH, "utf-8"));
}

export function saveTokens(tokens: Credentials): void {
  mkdirSync(dirname(TOKEN_PATH), { recursive: true });
  writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
}

/** Cliente OAuth2 já autenticado com os tokens salvos, pronto para chamar a API do Calendar. */
export function getAuthenticatedClient(): OAuth2Client {
  const tokens = loadStoredTokens();
  if (!tokens) {
    throw new Error(
      "Nenhuma credencial do Google Calendar encontrada. Rode `npm run auth:google` primeiro.",
    );
  }
  const client = createOAuthClient();
  client.setCredentials(tokens);
  client.on("tokens", (newTokens) => {
    saveTokens({ ...tokens, ...newTokens });
  });
  return client;
}
