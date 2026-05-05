export type Conversation = {
  id: number;
  folder_name: string;
  username: string | null;
  ig_id: string | null;
  title: string | null;
  message_count: number;
  last_ts: number | null;
  participants: string[];
};

export type Message = {
  id: number;
  conv_id: number;
  sender: string | null;
  ts_ms: number;
  content: string | null;
  has_media: number;
};

export type SearchResult = {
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
