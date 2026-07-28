import { db } from "../database.js";

export interface Reminder {
  id: number;
  message: string;
  remind_at: string;
  sent: 0 | 1;
  created_at: string;
}

export const remindersRepo = {
  create(message: string, remindAtIso: string): Reminder {
    return db
      .prepare("INSERT INTO reminders (message, remind_at) VALUES (?, ?) RETURNING *")
      .get(message, remindAtIso) as Reminder;
  },

  listDuePending(nowIso: string): Reminder[] {
    return db
      .prepare("SELECT * FROM reminders WHERE sent = 0 AND remind_at <= ? ORDER BY remind_at ASC")
      .all(nowIso) as Reminder[];
  },

  markSent(id: number): void {
    db.prepare("UPDATE reminders SET sent = 1 WHERE id = ?").run(id);
  },
};
