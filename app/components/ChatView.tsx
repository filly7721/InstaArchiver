"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Conversation, Message } from "../types";
import { MessageItem } from "./MessageItem";

type JumpAnchor = { ts: number; id: number };

type Props = {
  conversation: Conversation;
  jumpAnchor: JumpAnchor | null;
  // Bumped by the parent when the same anchor is requested again, so we can
  // re-trigger a jump even if (ts,id) hasn't changed.
  jumpToken: number;
};

const PAGE = 60;
const NEAR_EDGE = 200; // px from top/bottom that triggers fetching more

function cursor(m: Message) {
  return `${m.ts_ms}_${m.id}`;
}

export function ChatView({ conversation, jumpAnchor, jumpToken }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasOlder, setHasOlder] = useState(true);
  const [hasNewer, setHasNewer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [anchorId, setAnchorId] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Used to discard responses for stale conversation/anchor switches.
  const sessionRef = useRef(0);
  // For preserving scroll position when prepending older messages.
  const preserveScrollRef = useRef<{ prevHeight: number } | null>(null);
  // For initial scroll behavior after the messages list mounts.
  const pendingScrollRef = useRef<"bottom" | "anchor" | null>(null);

  // Initial load (or reload when conversation/anchor changes).
  useEffect(() => {
    const session = ++sessionRef.current;
    setLoading(true);
    setMessages([]);
    setAnchorId(null);

    const url = new URL(`/api/conversations/${conversation.id}/messages`, window.location.origin);
    url.searchParams.set("limit", String(PAGE));
    if (jumpAnchor) {
      url.searchParams.set("around", `${jumpAnchor.ts}_${jumpAnchor.id}`);
    }

    fetch(url)
      .then((r) => r.json())
      .then((data: { messages: Message[]; anchorId?: number }) => {
        if (sessionRef.current !== session) return;
        const list = data.messages ?? [];
        setMessages(list);
        if (jumpAnchor) {
          setAnchorId(data.anchorId ?? jumpAnchor.id);
          setHasOlder(list.length > 0);
          setHasNewer(list.length > 0);
          pendingScrollRef.current = "anchor";
        } else {
          setHasOlder(list.length === PAGE);
          setHasNewer(false);
          pendingScrollRef.current = "bottom";
        }
      })
      .finally(() => {
        if (sessionRef.current === session) setLoading(false);
      });
  }, [conversation.id, jumpAnchor, jumpToken]);

  // Run pending scroll positioning right after messages render.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const intent = pendingScrollRef.current;
    if (intent === "bottom") {
      el.scrollTop = el.scrollHeight;
      pendingScrollRef.current = null;
    } else if (intent === "anchor" && anchorId != null) {
      const node = el.querySelector(`[data-msg-id="${anchorId}"]`) as HTMLElement | null;
      if (node) {
        node.scrollIntoView({ block: "center" });
        pendingScrollRef.current = null;
      }
    }
  }, [messages, anchorId]);

  // Restore scroll offset after prepending older messages.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const preserve = preserveScrollRef.current;
    if (el && preserve) {
      el.scrollTop = el.scrollHeight - preserve.prevHeight;
      preserveScrollRef.current = null;
    }
  }, [messages]);

  const loadOlder = useCallback(async () => {
    if (loading || !hasOlder || messages.length === 0) return;
    const session = sessionRef.current;
    const first = messages[0];
    const el = scrollRef.current;
    if (el) preserveScrollRef.current = { prevHeight: el.scrollHeight };

    setLoading(true);
    try {
      const url = new URL(
        `/api/conversations/${conversation.id}/messages`,
        window.location.origin,
      );
      url.searchParams.set("before", cursor(first));
      url.searchParams.set("limit", String(PAGE));
      const res = await fetch(url);
      const data: { messages: Message[] } = await res.json();
      if (sessionRef.current !== session) return;
      const older = data.messages ?? [];
      if (older.length === 0) {
        setHasOlder(false);
      } else {
        setMessages((cur) => [...older, ...cur]);
        if (older.length < PAGE) setHasOlder(false);
      }
    } finally {
      if (sessionRef.current === session) setLoading(false);
    }
  }, [conversation.id, hasOlder, loading, messages]);

  const loadNewer = useCallback(async () => {
    if (loading || !hasNewer || messages.length === 0) return;
    const session = sessionRef.current;
    const last = messages[messages.length - 1];
    setLoading(true);
    try {
      const url = new URL(
        `/api/conversations/${conversation.id}/messages`,
        window.location.origin,
      );
      url.searchParams.set("after", cursor(last));
      url.searchParams.set("limit", String(PAGE));
      const res = await fetch(url);
      const data: { messages: Message[] } = await res.json();
      if (sessionRef.current !== session) return;
      const newer = data.messages ?? [];
      if (newer.length === 0) {
        setHasNewer(false);
      } else {
        setMessages((cur) => [...cur, ...newer]);
        if (newer.length < PAGE) setHasNewer(false);
      }
    } finally {
      if (sessionRef.current === session) setLoading(false);
    }
  }, [conversation.id, hasNewer, loading, messages]);

  function onScroll(e: React.UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (el.scrollTop < NEAR_EDGE) loadOlder();
    if (el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_EDGE) loadNewer();
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-(--color-bg-chat)">
      <header className="px-4 py-3 border-b border-(--color-border) shrink-0">
        <div className="font-medium">{conversation.title || conversation.username || conversation.folder_name}</div>
        <div className="text-[11px] text-(--color-text-dim)">
          {conversation.participants.join(", ") || "—"} · {conversation.message_count} messages
        </div>
      </header>
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto scroll-thin py-4"
      >
        {hasOlder && (
          <div className="text-center text-[11px] text-(--color-text-dim) py-2">
            {loading ? "Loading older…" : "Scroll up for more"}
          </div>
        )}
        {!hasOlder && messages.length > 0 && (
          <div className="text-center text-[11px] text-(--color-text-dim) py-2">
            Beginning of conversation
          </div>
        )}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const showHeader =
            !prev ||
            prev.sender !== m.sender ||
            m.ts_ms - prev.ts_ms > 5 * 60_000;
          return (
            <MessageItem
              key={m.id}
              message={m}
              showHeader={showHeader}
              isAnchor={m.id === anchorId}
            />
          );
        })}
        {hasNewer && (
          <div className="text-center text-[11px] text-(--color-text-dim) py-2">
            {loading ? "Loading newer…" : "Scroll down for more"}
          </div>
        )}
      </div>
    </div>
  );
}
