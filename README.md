# Insta Archiver

A self-hosted web app for browsing and full-text searching your Instagram message archive. Upload the `messages` folder from your Instagram data export and read your conversations in a clean Discord-style chat UI with fast keyword search across every message you've ever sent or received.

## Features

- **Folder upload** — drag in the `messages`, `inbox`, or a single conversation folder. Loose `.json` files are rejected so you can't accidentally import partial data. Re-importing the same folder is idempotent.
- **Discord-style chat view** — fixed-width avatar gutter so message text stays aligned, sender + timestamp on first message of a run, hover-revealed timestamps on continuations, deterministic per-sender avatar colors.
- **Bidirectional infinite scroll** — keyset pagination by `(timestamp, id)`. Scroll up for older, scroll down for newer.
- **Full-text Lightning-Fast search** — SQLite FTS5 index over every message. "Any of the words" matching with highlighted snippets.
- **Search options** — sort by best match, newest, or oldest; paginate through results; scope to a single conversation or search everything.
- **Jump to result** — clicking a search hit loads a window of messages around that point and keeps the target message highlighted.

## Tech

- [Next.js 16](https://nextjs.org/) (App Router) + React 19
- [Tailwind CSS 4](https://tailwindcss.com/)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) with SQLite [FTS5](https://www.sqlite.org/fts5.html) for storage and search
- TypeScript

## Why I built this

I faced issues using the instagram built-in search tool. it is filled with minor bugs, takes too long to search, and has a maximum limit of search results it shows. I was curious to read some old messages and the instagram app didnt help, so i built my own!

## Running it

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The SQLite database is created on first import at `./data/archive.db` (gitignored).

For a production build:

```bash
npm run build
npm start
```

## Using it

1. **Get your data from Instagram.** In the app or on the web, open **Accounts Center → Your information and permissions → Download your information**. Choose **Some of your information**, pick **Messages** under "Your Instagram activity," select **Download to device**, and set the format to **JSON**. Submit and wait for the email (minutes to hours). The in-app `i` tooltip has the full walkthrough.
2. **Unzip the export.** You'll get a folder structure like `your_instagram_activity/messages/inbox/<conversation>/message_1.json`.
3. **Import.** Click **Import folder** and pick one of:
   - the `messages` folder (imports every conversation),
   - the `inbox` folder (same), or
   - a single conversation folder (imports that conversation only).
4. **Browse.** Conversations appear in the left sidebar, sorted by most recent message. Click one to open it; the view starts at the latest message and you can scroll up to load older ones.
5. **Search.** Use the search bar at the top. Choose **Best match**, **Newest**, or **Oldest** sort. Click any result to jump to that message in context — it stays highlighted while you scroll around it.
6. **Re-import to refresh.** Re-importing a folder replaces that conversation's messages, so you can re-run the import after a fresh Instagram export without creating duplicates.

## Future improvements

- **Media rendering.** Photos, videos, and audio are flagged on import but currently only displayed as `[attachment]`.
- **Reactions and replies.** Stored fields are dropped today.
- **Group conversations.** The schema supports multiple participants, but the UI doesn't yet differentiate group chats from DMs (e.g. showing a group avatar or member list).
- **Date jump.** A calendar/timeline picker to jump directly to a date inside a conversation.
