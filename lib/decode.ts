// Instagram exports encode UTF-8 bytes as latin-1-escaped JSON.
// e.g. "ð§¶" is really the UTF-8 bytes for 🧶.
// Re-decode any string whose code points all fit in a single byte.
export function fixMojibake(s: string): string {
  if (!s) return s;
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 0xff) return s;
  }
  try {
    return Buffer.from(s, "latin1").toString("utf8");
  } catch {
    return s;
  }
}
