import "./db/database.js";
import { assertLlmConfigured } from "./config.js";
import { startReminderScheduler } from "./scheduler/reminderScheduler.js";
import { createBot } from "./telegram/bot.js";
import { logger } from "./utils/logger.js";

async function main(): Promise<void> {
  assertLlmConfigured();

  const bot = createBot();
  startReminderScheduler(bot);

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));

  await bot.launch();
  logger.info("Assessor pessoal rodando. Envie /start para o bot no Telegram.");
}

main().catch((err) => {
  logger.error({ err }, "Falha ao iniciar o assessor");
  process.exit(1);
});
