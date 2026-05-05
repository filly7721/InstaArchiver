"use client";

// Deterministic palette so the same sender always lands on the same color.
const PALETTE = [
  "#5b8cff", "#8a5bff", "#ff5b9c", "#ff7a5b", "#f0a93a",
  "#52b788", "#3aa9c7", "#a36cff", "#d65b5b", "#7baf5b",
];

function hashPick(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(h) % PALETTE.length];
}

function initial(name: string): string {
  for (const ch of name) {
    if (ch.trim()) return ch.toUpperCase();
  }
  return "?";
}

export function Avatar({ name, size = 36 }: { name: string | null; size?: number }) {
  const safe = name ?? "?";
  const bg = hashPick(safe);
  return (
    <div
      aria-hidden
      className="rounded-full flex items-center justify-center font-medium text-white shrink-0 select-none"
      style={{ width: size, height: size, background: bg, fontSize: size * 0.42 }}
    >
      {initial(safe)}
    </div>
  );
}
