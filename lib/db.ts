import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "archive.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  _db = db;
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      folder_name   TEXT UNIQUE NOT NULL,
      username      TEXT,
      ig_id         TEXT,
      title         TEXT,
      message_count INTEGER NOT NULL DEFAULT 0,
      last_ts       INTEGER
    );

    CREATE TABLE IF NOT EXISTS participants (
      conv_id INTEGER NOT NULL,
      name    TEXT NOT NULL,
      PRIMARY KEY (conv_id, name),
      FOREIGN KEY (conv_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      conv_id   INTEGER NOT NULL,
      sender    TEXT,
      ts_ms     INTEGER NOT NULL,
      content   TEXT,
      has_media INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (conv_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conv_ts ON messages(conv_id, ts_ms, id);

    CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
      content,
      content='messages',
      content_rowid='id',
      tokenize='unicode61 remove_diacritics 2'
    );

    CREATE TRIGGER IF NOT EXISTS messages_ai AFTER INSERT ON messages BEGIN
      INSERT INTO messages_fts(rowid, content) VALUES (new.id, new.content);
    END;
    CREATE TRIGGER IF NOT EXISTS messages_ad AFTER DELETE ON messages BEGIN
      INSERT INTO messages_fts(messages_fts, rowid, content) VALUES('delete', old.id, old.content);
    END;
    CREATE TRIGGER IF NOT EXISTS messages_au AFTER UPDATE ON messages BEGIN
      INSERT INTO messages_fts(messages_fts, rowid, content) VALUES('delete', old.id, old.content);
      INSERT INTO messages_fts(rowid, content) VALUES (new.id, new.content);
    END;
  `);
}

export type ConversationRow = {
  id: number;
  folder_name: string;
  username: string | null;
  ig_id: string | null;
  title: string | null;
  message_count: number;
  last_ts: number | null;
};

export type MessageRow = {
  id: number;
  conv_id: number;
  sender: string | null;
  ts_ms: number;
  content: string | null;
  has_media: number;
};
