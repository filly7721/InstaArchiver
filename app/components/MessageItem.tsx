"use client";

import { forwardRef } from "react";
import type { Message } from "../types";
import { Avatar } from "./Avatar";

type Props = {
  message: Message;
  showHeader: boolean;
  isAnchor: boolean;
};

const AVATAR_SIZE = 36;
// Width of the left gutter; matches the avatar size so headers and
// continuations line up under the same content column.
const GUTTER_PX = AVATAR_SIZE;

// Discord-style: only the first message in a run shows the avatar, sender
// name, and full timestamp. Continuations reserve the same gutter width
// (showing a small hover-revealed timestamp) so message text never shifts.
export const MessageItem = forwardRef<HTMLDivElement, Props>(function MessageItem(
  { message, showHeader, isAnchor },
  ref,
) {
  const ts = new Date(message.ts_ms);
  return (
    <div
      ref={ref}
      data-msg-id={message.id}
      className={`group flex gap-3 px-4 ${showHeader ? "mt-3" : ""} ${
        isAnchor
          ? "bg-(--color-accent-dim)/40 border-l-2 border-(--color-accent)"
          : "border-l-2 border-transparent hover:bg-(--color-bg-elev)/40"
      }`}
    >
      <div
        className="shrink-0 relative flex items-start"
        style={{ width: GUTTER_PX }}
      >
        {showHeader ? (
          <Avatar name={message.sender} size={AVATAR_SIZE} />
        ) : (
          // Absolute so a 12-hour "12:34 PM" can extend past the narrow
          // gutter without pushing the message text or wrapping.
          <span className="absolute right-1 top-1 text-[10px] leading-none text-(--color-text-dim) opacity-0 group-hover:opacity-100 select-none whitespace-nowrap pointer-events-none">
            {ts.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        {showHeader && (
          <div className="flex items-baseline gap-2">
            <span className="font-medium text-(--color-text)">
              {message.sender ?? "Unknown"}
            </span>
            <span className="text-[11px] text-(--color-text-dim)">{formatTimestamp(ts)}</span>
          </div>
        )}
        <div className="break-words whitespace-pre-wrap">
          {message.content ?? (
            <span className="italic text-(--color-text-dim)">
              {message.has_media ? "[attachment]" : "[no text]"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

function formatTimestamp(ts: Date): string {
  const now = new Date();
  const sameDay =
    ts.getFullYear() === now.getFullYear() &&
    ts.getMonth() === now.getMonth() &&
    ts.getDate() === now.getDate();
  if (sameDay) {
    return `Today at ${ts.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  return ts.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
