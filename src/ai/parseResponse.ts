import type { ParsedIntent } from "./types.js";

function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : raw).trim();
}

export function parseIntentResponse(raw: string, originalMessage: string): ParsedIntent {
  try {
    const parsed = JSON.parse(extractJson(raw)) as Record<string, unknown>;

    switch (parsed.type) {
      case "task":
        if (typeof parsed.title === "string") {
          return {
            type: "task",
            title: parsed.title,
            dueAt: typeof parsed.dueAt === "string" ? parsed.dueAt : null,
          };
        }
        break;
      case "note":
        if (typeof parsed.content === "string") {
          return { type: "note", content: parsed.content };
        }
        break;
      case "reminder":
        if (typeof parsed.message === "string" && typeof parsed.remindAt === "string") {
          return { type: "reminder", message: parsed.message, remindAt: parsed.remindAt };
        }
        break;
      case "calendar_event":
        if (typeof parsed.title === "string" && typeof parsed.startAt === "string") {
          return {
            type: "calendar_event",
            title: parsed.title,
            startAt: parsed.startAt,
            endAt: typeof parsed.endAt === "string" ? parsed.endAt : null,
            description: typeof parsed.description === "string" ? parsed.description : null,
          };
        }
        break;
      case "query":
        if (
          typeof parsed.queryType === "string" &&
          ["today", "week", "tasks_pending", "notes"].includes(parsed.queryType)
        ) {
          return {
            type: "query",
            queryType: parsed.queryType as "today" | "week" | "tasks_pending" | "notes",
            raw: typeof parsed.raw === "string" ? parsed.raw : originalMessage,
          };
        }
        break;
    }
  } catch {
    // cai no fallback abaixo
  }
  return { type: "unknown", raw: originalMessage };
}
