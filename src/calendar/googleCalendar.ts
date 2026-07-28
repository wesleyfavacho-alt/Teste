import { google } from "googleapis";
import { getAuthenticatedClient } from "./googleAuth.js";

export interface CalendarEventInput {
  title: string;
  startAt: string;
  endAt: string | null;
  description: string | null;
}

export interface CalendarEventSummary {
  id: string;
  title: string;
  startAt: string;
  endAt: string | null;
}

function calendarClient() {
  return google.calendar({ version: "v3", auth: getAuthenticatedClient() });
}

function defaultEnd(startAt: string): string {
  const start = new Date(startAt);
  return new Date(start.getTime() + 60 * 60 * 1000).toISOString();
}

export async function createCalendarEvent(input: CalendarEventInput): Promise<CalendarEventSummary> {
  const calendar = calendarClient();
  const { data } = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: input.title,
      description: input.description ?? undefined,
      start: { dateTime: input.startAt },
      end: { dateTime: input.endAt ?? defaultEnd(input.startAt) },
    },
  });

  return {
    id: data.id ?? "",
    title: data.summary ?? input.title,
    startAt: data.start?.dateTime ?? input.startAt,
    endAt: data.end?.dateTime ?? null,
  };
}

export async function listEventsBetween(
  timeMinIso: string,
  timeMaxIso: string,
): Promise<CalendarEventSummary[]> {
  const calendar = calendarClient();
  const { data } = await calendar.events.list({
    calendarId: "primary",
    timeMin: timeMinIso,
    timeMax: timeMaxIso,
    singleEvents: true,
    orderBy: "startTime",
  });

  return (data.items ?? []).map((event) => ({
    id: event.id ?? "",
    title: event.summary ?? "(sem título)",
    startAt: event.start?.dateTime ?? event.start?.date ?? "",
    endAt: event.end?.dateTime ?? event.end?.date ?? null,
  }));
}
