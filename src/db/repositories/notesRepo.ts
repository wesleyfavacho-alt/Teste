import { db } from "../database.js";

export interface Note {
  id: number;
  content: string;
  created_at: string;
}

export const notesRepo = {
  create(content: string): Note {
    return db
      .prepare("INSERT INTO notes (content) VALUES (?) RETURNING *")
      .get(content) as Note;
  },

  listRecent(limit = 10): Note[] {
    return db
      .prepare("SELECT * FROM notes ORDER BY created_at DESC LIMIT ?")
      .all(limit) as Note[];
  },
};
