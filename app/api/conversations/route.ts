import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, folder_name, username, ig_id, title, message_count, last_ts
       FROM conversations
       ORDER BY COALESCE(last_ts, 0) DESC`,
    )
    .all() as {
    id: number;
    folder_name: string;
    username: string | null;
    ig_id: string | null;
    title: string | null;
    message_count: number;
    last_ts: number | null;
  }[];

  const partsStmt = db.prepare(`SELECT name FROM participants WHERE conv_id = ? ORDER BY name`);
  const conversations = rows.map((r) => ({
    ...r,
    participants: (partsStmt.all(r.id) as { name: string }[]).map((p) => p.name),
  }));

  return Response.json({ conversations });
}
