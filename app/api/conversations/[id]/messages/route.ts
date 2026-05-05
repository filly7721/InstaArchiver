import { type NextRequest } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

// Cursors are encoded as "<ts_ms>_<id>" so we can paginate with a
// strict (ts, id) tiebreaker — multiple messages can share a timestamp.
function parseCursor(raw: string | null): { ts: number; id: number } | null {
  if (!raw) return null;
  const m = raw.match(/^(\d+)_(\d+)$/);
  if (!m) return null;
  return { ts: Number(m[1]), id: Number(m[2]) };
}

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const convId = Number(id);
  if (!Number.isFinite(convId)) {
    return Response.json({ error: "invalid conversation id" }, { status: 400 });
  }

  const sp = request.nextUrl.searchParams;
  const limit = Math.min(Number(sp.get("limit")) || DEFAULT_LIMIT, MAX_LIMIT);
  const before = parseCursor(sp.get("before"));
  const after = parseCursor(sp.get("after"));
  const around = parseCursor(sp.get("around"));

  const db = getDb();

  if (around) {
    // Window centered on a specific message — used after navigating from a
    // search hit. Returns chronological order with the anchor included.
    const half = Math.floor(limit / 2);
    const olderRows = db
      .prepare(
        `SELECT id, conv_id, sender, ts_ms, content, has_media
         FROM messages
         WHERE conv_id = ? AND (ts_ms < ? OR (ts_ms = ? AND id < ?))
         ORDER BY ts_ms DESC, id DESC LIMIT ?`,
      )
      .all(convId, around.ts, around.ts, around.id, half)
      .reverse();
    const newerRows = db
      .prepare(
        `SELECT id, conv_id, sender, ts_ms, content, has_media
         FROM messages
         WHERE conv_id = ? AND (ts_ms > ? OR (ts_ms = ? AND id >= ?))
         ORDER BY ts_ms ASC, id ASC LIMIT ?`,
      )
      .all(convId, around.ts, around.ts, around.id, half + 1);
    return Response.json({
      messages: [...olderRows, ...newerRows],
      anchorId: around.id,
    });
  }

  if (after) {
    const rows = db
      .prepare(
        `SELECT id, conv_id, sender, ts_ms, content, has_media
         FROM messages
         WHERE conv_id = ? AND (ts_ms > ? OR (ts_ms = ? AND id > ?))
         ORDER BY ts_ms ASC, id ASC LIMIT ?`,
      )
      .all(convId, after.ts, after.ts, after.id, limit);
    return Response.json({ messages: rows });
  }

  // Default and `before` both fetch the latest N (or N before cursor),
  // returned in chronological order.
  const rows = before
    ? db
        .prepare(
          `SELECT id, conv_id, sender, ts_ms, content, has_media
           FROM messages
           WHERE conv_id = ? AND (ts_ms < ? OR (ts_ms = ? AND id < ?))
           ORDER BY ts_ms DESC, id DESC LIMIT ?`,
        )
        .all(convId, before.ts, before.ts, before.id, limit)
    : db
        .prepare(
          `SELECT id, conv_id, sender, ts_ms, content, has_media
           FROM messages
           WHERE conv_id = ?
           ORDER BY ts_ms DESC, id DESC LIMIT ?`,
        )
        .all(convId, limit);

  return Response.json({ messages: (rows as unknown[]).reverse() });
}
