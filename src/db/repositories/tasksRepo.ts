import { db } from "../database.js";

export interface Task {
  id: number;
  title: string;
  status: "pending" | "done";
  due_at: string | null;
  created_at: string;
  updated_at: string;
}

export const tasksRepo = {
  create(title: string, dueAt: string | null): Task {
    const stmt = db.prepare(
      "INSERT INTO tasks (title, due_at) VALUES (?, ?) RETURNING *",
    );
    return stmt.get(title, dueAt) as Task;
  },

  listPending(): Task[] {
    return db
      .prepare("SELECT * FROM tasks WHERE status = 'pending' ORDER BY due_at IS NULL, due_at ASC")
      .all() as Task[];
  },

  markDone(id: number): Task | undefined {
    return db
      .prepare(
        "UPDATE tasks SET status = 'done', updated_at = datetime('now') WHERE id = ? RETURNING *",
      )
      .get(id) as Task | undefined;
  },

  findDueBetween(startIso: string, endIso: string): Task[] {
    return db
      .prepare(
        "SELECT * FROM tasks WHERE status = 'pending' AND due_at IS NOT NULL AND due_at BETWEEN ? AND ? ORDER BY due_at ASC",
      )
      .all(startIso, endIso) as Task[];
  },
};
