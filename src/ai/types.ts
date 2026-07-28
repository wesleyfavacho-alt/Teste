export type ParsedIntent =
  | { type: "task"; title: string; dueAt: string | null }
  | { type: "note"; content: string }
  | { type: "reminder"; message: string; remindAt: string }
  | {
      type: "calendar_event";
      title: string;
      startAt: string;
      endAt: string | null;
      description: string | null;
    }
  | { type: "query"; queryType: "today" | "week" | "tasks_pending" | "notes"; raw: string }
  | { type: "unknown"; raw: string };

export interface LlmProvider {
  parseIntent(message: string, nowIso: string, timezone: string): Promise<ParsedIntent>;
  parseIntentFromImage(
    imageBase64: string,
    mimeType: string,
    caption: string | undefined,
    nowIso: string,
    timezone: string,
  ): Promise<ParsedIntent>;
}
