import cron from "node-cron";
import type { Telegraf } from "telegraf";
import { remindersRepo } from "../db/repositories/remindersRepo.js";
import { getOwnerChatId } from "../telegram/ownerLock.js";
import { logger } from "../utils/logger.js";

/** Roda a cada minuto e dispara no Telegram os lembretes cuja hora já chegou. */
export function startReminderScheduler(bot: Telegraf): void {
  cron.schedule("* * * * *", async () => {
    const ownerChatId = getOwnerChatId();
    if (!ownerChatId) return;

    const due = remindersRepo.listDuePending(new Date().toISOString());
    for (const reminder of due) {
      try {
        await bot.telegram.sendMessage(ownerChatId, `⏰ Lembrete: ${reminder.message}`);
        remindersRepo.markSent(reminder.id);
      } catch (err) {
        logger.error({ err, reminderId: reminder.id }, "Falha ao enviar lembrete");
      }
    }
  });

  logger.info("Agendador de lembretes iniciado (checagem a cada minuto).");
}
