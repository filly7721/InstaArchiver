"use client";

import { useCallback, useEffect, useState } from "react";
import type { Conversation, SearchResult } from "./types";
import { UploadZone } from "./components/UploadZone";
import { ConversationList } from "./components/ConversationList";
import { ChatView } from "./components/ChatView";
import { SearchBar } from "./components/SearchBar";

type JumpAnchor = { ts: number; id: number };

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [jumpAnchor, setJumpAnchor] = useState<JumpAnchor | null>(null);
  // Bumped on every jump so ChatView re-runs even if (ts,id) is unchanged.
  const [jumpToken, setJumpToken] = useState(0);

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/conversations");
    const data: { conversations: Conversation[] } = await res.json();
    setConversations(data.conversations ?? []);
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  function handleSelect(id: number) {
    setSelectedId(id);
    setJumpAnchor(null);
    setJumpToken((t) => t + 1);
  }

  function handleJump(r: SearchResult) {
    setSelectedId(r.conv_id);
    setJumpAnchor({ ts: r.ts_ms, id: r.id });
    setJumpToken((t) => t + 1);
  }

  const selected = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex flex-1 h-screen min-h-0 bg-(--color-bg-app) text-(--color-text)">
      <aside className="w-72 flex flex-col min-h-0 border-r border-(--color-border) bg-(--color-bg-side) shrink-0">
        <UploadZone onImported={loadConversations} />
        <ConversationList
          conversations={conversations}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
      </aside>
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="px-4 py-3 border-b border-(--color-border) bg-(--color-bg-side)">
          <SearchBar scopeConvId={selectedId} onJump={handleJump} />
        </div>
        {selected ? (
          <ChatView conversation={selected} jumpAnchor={jumpAnchor} jumpToken={jumpToken} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-(--color-text-dim) text-sm">
            {conversations.length === 0
              ? "Import a folder to begin."
              : "Select a conversation."}
          </div>
        )}
      </main>
    </div>
  );
}
