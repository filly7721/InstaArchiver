"use client";

import { useRef, useState } from "react";
import { HowToGetData } from "./HowToGetData";

type Props = { onImported: () => void };

export function UploadZone({ onImported }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setMessage(null);

    const files = Array.from(fileList);
    const direct = files.filter((f) => !relativePathOf(f).includes("/"));
    if (direct.length > 0 && files.length === direct.length) {
      setError(
        "Loose .json files aren't accepted. Upload a folder (the conversation folder, the inbox folder, or the messages folder).",
      );
      return;
    }

    const jsons = files.filter((f) => f.name.toLowerCase().endsWith(".json"));
    if (jsons.length === 0) {
      setError("No .json files found in the selected folder.");
      return;
    }

    const form = new FormData();
    for (const f of jsons) {
      form.append("files", f, f.name);
      form.append("paths", relativePathOf(f));
    }

    setBusy(true);
    try {
      const res = await fetch("/api/import", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error ?? `Upload failed (${res.status})`);
      } else {
        setMessage(
          `Imported ${json.conversations} conversation${
            json.conversations === 1 ? "" : "s"
          } and ${json.messages} message${json.messages === 1 ? "" : "s"}.`,
        );
        onImported();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="px-3 py-3 border-b border-(--color-border)">
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex-1 text-sm rounded-md bg-(--color-accent-dim) hover:bg-(--color-accent) hover:text-white text-(--color-text) py-2 transition-colors disabled:opacity-50"
        >
          {busy ? "Importing…" : "Import folder"}
        </button>
        <HowToGetData />
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        // @ts-expect-error — non-standard but widely supported folder picker
        webkitdirectory=""
        directory=""
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {message && <p className="mt-2 text-xs text-(--color-text-dim)">{message}</p>}
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      <p className="mt-2 text-[11px] text-(--color-text-dim) leading-snug">
        Pick the <code>messages</code> folder, the <code>inbox</code> folder, or a single
        conversation folder from your Instagram export.
      </p>
    </div>
  );
}

function relativePathOf(f: File): string {
  // webkitRelativePath is set when files come from a directory picker.
  const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
  return rel && rel.length > 0 ? rel : f.name;
}
