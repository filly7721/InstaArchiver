import { getDb } from "./db";
import { fixMojibake } from "./decode";

type RawMessage = {
  sender_name?: string;
  timestamp_ms?: number;
  content?: string;
  photos?: unknown[];
  videos?: unknown[];
  audio_files?: unknown[];
  share?: unknown;
  reactions?: unknown[];
};

type RawDump = {
  participants?: { name?: string }[];
  messages?: RawMessage[];
  title?: string;
};

export type FolderUpload = {
  folderName: string;
  jsons: string[]; // raw JSON file contents
};

export type ImportResult = {
  conversations: number;
  messages: number;
  skipped: { folder: string; reason: string }[];
};

// Folder names look like "username_1234567890" or "1234567890".
// Username is everything before the LAST underscore; the trailing run of digits is the id.
export function parseFolderName(folderName: string): { username: string | null; igId: string | null } {
  const m = folderName.match(/^(.*)_(\d+)$/);
  if (m) return { username: m[1] || null, igId: m[2] };
  if (/^\d+$/.test(folderName)) return { username: null, igId: folderName };
  return { username: folderName, igId: null };
}

function hasMedia(m: RawMessage): boolean {
  return Boolean(
    (m.photos && m.photos.length) ||
      (m.videos && m.videos.length) ||
      (m.audio_files && m.audio_files.length) ||
      m.share,
  );
}

export function importFolders(uploads: FolderUpload[]): ImportResult {
  const db = getDb();
  const result: ImportResult = { conversations: 0, messages: 0, skipped: [] };

  const upsertConv = db.prepare(`
    INSERT INTO conversations (folder_name, username, ig_id, title, message_count, last_ts)
    VALUES (@folder_name, @username, @ig_id, @title, 0, NULL)
    ON CONFLICT(folder_name) DO UPDATE SET
      username = excluded.username,
      ig_id    = excluded.ig_id,
      title    = COALESCE(excluded.title, conversations.title)
    RETURNING id
  `);
  // Re-importing a folder replaces its messages so the import is idempotent.
  const clearMessages = db.prepare(`DELETE FROM messages WHERE conv_id = ?`);
  const insertParticipant = db.prepare(
    `INSERT OR IGNORE INTO participants (conv_id, name) VALUES (?, ?)`,
  );
  const insertMessage = db.prepare(`
    INSERT INTO messages (conv_id, sender, ts_ms, content, has_media)
    VALUES (?, ?, ?, ?, ?)
  `);
  const updateConvStats = db.prepare(`
    UPDATE conversations
    SET message_count = (SELECT COUNT(*) FROM messages WHERE conv_id = ?),
        last_ts       = (SELECT MAX(ts_ms)  FROM messages WHERE conv_id = ?)
    WHERE id = ?
  `);

  const run = db.transaction((batch: FolderUpload[]) => {
    for (const upload of batch) {
      const { folderName, jsons } = upload;
      const dumps: RawDump[] = [];
      for (const raw of jsons) {
        try {
          dumps.push(JSON.parse(raw) as RawDump);
        } catch {
          result.skipped.push({ folder: folderName, reason: "invalid JSON" });
        }
      }
      if (dumps.length === 0) continue;

      const { username, igId } = parseFolderName(folderName);
      const title = fixMojibake(dumps.find((d) => d.title)?.title ?? "") || null;

      const row = upsertConv.get({
        folder_name: folderName,
        username,
        ig_id: igId,
        title,
      }) as { id: number };
      const convId = row.id;
      clearMessages.run(convId);

      const seenParticipants = new Set<string>();
      for (const d of dumps) {
        for (const p of d.participants ?? []) {
          const name = fixMojibake(p?.name ?? "");
          if (name && !seenParticipants.has(name)) {
            seenParticipants.add(name);
            insertParticipant.run(convId, name);
          }
        }
      }

      let count = 0;
      for (const d of dumps) {
        for (const m of d.messages ?? []) {
          if (typeof m.timestamp_ms !== "number") continue;
          const sender = m.sender_name ? fixMojibake(m.sender_name) : null;
          const content = m.content ? fixMojibake(m.content) : null;
          insertMessage.run(convId, sender, m.timestamp_ms, content, hasMedia(m) ? 1 : 0);
          count++;
        }
      }

      updateConvStats.run(convId, convId, convId);
      result.conversations++;
      result.messages += count;
    }
  });

  run(uploads);
  return result;
}
