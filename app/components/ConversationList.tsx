"use client";

import type { Conversation } from "../types";

type Props = {
  conversations: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
};

export function ConversationList({ conversations, selectedId, onSelect }: Props) {
  if (conversations.length === 0) {
    return (
      <div className="p-4 text-xs text-(--color-text-dim)">
        No conversations yet. Import a folder to get started.
      </div>
    );
  }

  return (
    <ul className="flex-1 overflow-y-auto scroll-thin">
      {conversations.map((c) => {
        const display = displayName(c);
        const selected = selectedId === c.id;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              className={`w-full text-left px-3 py-2 hover:bg-(--color-bg-elev) transition-colors ${
                selected ? "bg-(--color-bg-elev)" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm">{display}</span>
                <span className="text-[11px] text-(--color-text-dim) shrink-0">
                  {c.message_count}
                </span>
              </div>
              {c.username && c.ig_id && (
                <div className="text-[11px] text-(--color-text-dim) truncate">
                  @{c.username}
                </div>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function displayName(c: Conversation): string {
  if (c.title) return c.title;
  if (c.username) return c.username;
  const other = c.participants.find((p) => p.toLowerCase() !== "instagram user");
  return other ?? c.folder_name;
}
