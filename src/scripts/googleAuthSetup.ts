import { createServer } from "node:http";
import { URL } from "node:url";
import { CALENDAR_SCOPES, createOAuthClient, saveTokens } from "../calendar/googleAuth.js";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  const client = createOAuthClient();
  const redirect = new URL(config.google.redirectUri);
  const port = Number(redirect.port) || 80;

  const authUrl = client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: CALENDAR_SCOPES,
  });

  console.log("\nAbra esta URL no navegador e autorize o acesso ao Google Calendar:\n");
  console.log(authUrl, "\n");

  await new Promise<void>((resolve, reject) => {
    const server = createServer((req, res) => {
      if (!req.url) return;
      const url = new URL(req.url, config.google.redirectUri);
      const code = url.searchParams.get("code");
      if (!code) {
        res.writeHead(400).end("Código de autorização ausente.");
        return;
      }

      client
        .getToken(code)
        .then(({ tokens }) => {
          saveTokens(tokens);
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end("<h2>Google Calendar conectado! Pode fechar esta aba.</h2>");
          server.close();
          resolve();
        })
        .catch((err) => {
          res.writeHead(500).end("Erro ao trocar o código por tokens.");
          server.close();
          reject(err);
        });
    });

    server.listen(port, () => {
      logger.info(`Aguardando autorização em ${config.google.redirectUri} ...`);
    });
  });

  console.log("\nTokens salvos em data/google-token.json. Pode iniciar o bot normalmente.\n");
}

main().catch((err) => {
  console.error("Falha na autenticação com o Google:", err);
  process.exit(1);
});
