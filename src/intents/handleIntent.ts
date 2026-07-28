import { createCalendarEvent, listEventsBetween } from "../calendar/googleCalendar.js";
import { config } from "../config.js";
import { notesRepo } from "../db/repositories/notesRepo.js";
import { remindersRepo } from "../db/repositories/remindersRepo.js";
import { tasksRepo } from "../db/repositories/tasksRepo.js";
import { addDaysIso, formatDateTime, startOfDayIso } from "../utils/dates.js";
import { logger } from "../utils/logger.js";
import type { ParsedIntent } from "../ai/types.js";

const tz = config.timezone;

export async function handleIntent(intent: ParsedIntent): Promise<string> {
  switch (intent.type) {
    case "task": {
      const task = tasksRepo.create(intent.title, intent.dueAt);
      const dueText = task.due_at ? ` (prazo: ${formatDateTime(task.due_at, tz)})` : "";
      return `✅ Tarefa registrada: "${task.title}"${dueText}`;
    }

    case "note": {
      notesRepo.create(intent.content);
      return `📝 Nota salva.`;
    }

    case "reminder": {
      const reminder = remindersRepo.create(intent.message, intent.remindAt);
      return `⏰ Vou te lembrar em ${formatDateTime(reminder.remind_at, tz)}: "${reminder.message}"`;
    }

    case "calendar_event": {
      try {
        const event = await createCalendarEvent({
          title: intent.title,
          startAt: intent.startAt,
          endAt: intent.endAt,
          description: intent.description,
        });
        return `📅 Compromisso criado: "${event.title}" em ${formatDateTime(event.startAt, tz)}`;
      } catch (err) {
        logger.error({ err }, "Falha ao criar evento no Google Calendar");
        return `⚠️ Não consegui criar o compromisso no Google Calendar (verifique se já rodou "npm run auth:google"). Guardei os detalhes só nesta conversa: "${intent.title}" em ${formatDateTime(intent.startAt, tz)}`;
      }
    }

    case "query":
      return handleQuery(intent.queryType);

    case "unknown":
    default:
      return `🤔 Não entendi direito. Pode reformular? Você pode me pedir para criar uma tarefa, uma nota, um lembrete, marcar um compromisso, ou perguntar "o que tenho hoje?".`;
  }
}

async function handleQuery(queryType: "today" | "week" | "tasks_pending" | "notes"): Promise<string> {
  switch (queryType) {
    case "today":
    case "week": {
      const start = startOfDayIso(tz);
      const end = addDaysIso(start, queryType === "today" ? 1 : 7);

      const tasks = tasksRepo.findDueBetween(start, end);
      let events: Awaited<ReturnType<typeof listEventsBetween>> = [];
      try {
        events = await listEventsBetween(start, end);
      } catch (err) {
        logger.error({ err }, "Falha ao listar eventos do Google Calendar");
      }

      if (tasks.length === 0 && events.length === 0) {
        return queryType === "today" ? "🎉 Nada marcado para hoje." : "🎉 Nada marcado para os próximos 7 dias.";
      }

      const lines: string[] = [];
      for (const event of events) {
        lines.push(`📅 ${formatDateTime(event.startAt, tz)} — ${event.title}`);
      }
      for (const task of tasks) {
        lines.push(`✅ ${task.due_at ? formatDateTime(task.due_at, tz) + " — " : ""}${task.title}`);
      }
      const title = queryType === "today" ? "Hoje:" : "Próximos 7 dias:";
      return `${title}\n${lines.join("\n")}`;
    }

    case "tasks_pending": {
      const tasks = tasksRepo.listPending();
      if (tasks.length === 0) return "🎉 Nenhuma tarefa pendente.";
      return `Tarefas pendentes:\n${tasks
        .map((t) => `• ${t.title}${t.due_at ? ` (${formatDateTime(t.due_at, tz)})` : ""}`)
        .join("\n")}`;
    }

    case "notes": {
      const notes = notesRepo.listRecent();
      if (notes.length === 0) return "Nenhuma nota salva ainda.";
      return `Últimas notas:\n${notes.map((n) => `• ${n.content}`).join("\n")}`;
    }
  }
}
