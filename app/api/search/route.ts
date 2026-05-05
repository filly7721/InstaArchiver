import { type NextRequest } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Build an FTS5 OR query: any token must match. Tokens with FTS-special
// characters are quoted; bare punctuation tokens are dropped.
function buildFtsQuery(input: string): string | null {
  const tokens = input
    .split(/\s+/)
    .map((t) => t.replace(/"/g, "").trim())
    .filter((t) => /[\p{L}\p{N}]/u.test(t));
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t}"`).join(" OR ");
}

type Row = {
  id: number;
  conv_id: number;
  sender: string | null;
  ts_ms: number;
  content: string | null;
  folder_name: string;
  username: string | null;
  title: string | null;
  snippet: string;
};

// Distinct sentinels FTS5 wraps around matches. We HTML-escape the snippet
// first, then swap the (already-safe) sentinels for <mark> tags so highlights
// can never be confused with HTML in the message body.
const OPEN_SENTINEL = "[[MARK_OPEN]]";
const CLOSE_SENTINEL = "[[MARK_CLOSE]]";

type Sort = "rank" | "asc" | "desc";
const ORDER_BY: Record<Sort, string> = {
  rank: "rank",
  asc: "m.ts_ms ASC, m.id ASC",
  desc: "m.ts_ms DESC, m.id DESC",
};

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const convIdRaw = sp.get("conv");
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 20, 1), 100);
  const offset = Math.max(Number(sp.get("offset")) || 0, 0);
  const sort: Sort =
    sp.get("sort") === "asc" ? "asc" : sp.get("sort") === "desc" ? "desc" : "rank";

  if (!q) return Response.json({ results: [], total: 0, limit, offset });
  const fts = buildFtsQuery(q);
  if (!fts) return Response.json({ results: [], total: 0, limit, offset });

  const db = getDb();
  const baseParams: (string | number)[] = [fts];
  let where = "";
  if (convIdRaw) {
    const convId = Number(convIdRaw);
    if (Number.isFinite(convId)) {
      where = "AND m.conv_id = ?";
      baseParams.push(convId);
    }
  }

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS n
       FROM messages_fts
       JOIN messages m ON m.id = messages_fts.rowid
       WHERE messages_fts MATCH ?
       ${where}`,
    )
    .get(...baseParams) as { n: number };

  const rows = db
    .prepare(
      `SELECT m.id, m.conv_id, m.sender, m.ts_ms, m.content,
              c.folder_name, c.username, c.title,
              snippet(messages_fts, 0, ?, ?, '…', 12) AS snippet
       FROM messages_fts
       JOIN messages m ON m.id = messages_fts.rowid
       JOIN conversations c ON c.id = m.conv_id
       WHERE messages_fts MATCH ?
       ${where}
       ORDER BY ${ORDER_BY[sort]}
       LIMIT ? OFFSET ?`,
    )
    .all(OPEN_SENTINEL, CLOSE_SENTINEL, ...baseParams, limit, offset) as Row[];

  const escOpen = escapeHtml(OPEN_SENTINEL);
  const escClose = escapeHtml(CLOSE_SENTINEL);
  const results = rows.map((r) => ({
    ...r,
    snippet: escapeHtml(r.snippet).split(escOpen).join("<mark>").split(escClose).join("</mark>"),
  }));

  return Response.json({ results, total: totalRow.n, limit, offset });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
