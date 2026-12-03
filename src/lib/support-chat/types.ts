export type SupportActor = "guest" | "client";

export interface SupportLastMessage {
  id: number;
  type: string;
  preview: string;
  sender_type: "client" | "support";
  is_deleted: boolean;
  at: string;
}

export interface SupportTicket {
  id: number;
  number: number;
  title: string;
  status: "open" | "closed";
  status_label?: string;
  stage: "new" | "in_progress" | "resolved";
  stage_label?: string;
  close_requested: boolean;
  close_requested_at: string | null;
  closed_at: string | null;
  can_send: boolean;
  can_request_close: boolean;
  unread_count: number;
  counterpart_last_read_message_id: number | null;
  created_at: string;
  updated_at: string;
  last_message: SupportLastMessage | null;
}

export type SupportMessageType = "text" | "image" | "voice" | "location" | (string & {});

export interface SupportMessage {
  id: number;
  conversation_id: number;
  sender_type: "client" | "support";
  sender_id: number | null;
  type: SupportMessageType;
  body: string | null;
  metadata: Record<string, unknown> | null;
  client_message_id: string;
  delivered_at: string | null;
  read_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  media_url: string | null;
}

/** A message that exists only in this browser until the server confirms it. */
export interface PendingMessage {
  /** Always the `client_message_id`; reused on every retry. */
  localId: string;
  type: "text" | "location" | "image" | "voice";
  body?: string;
  file?: Blob;
  fileName?: string;
  previewUrl?: string;
  metadata?: Record<string, string | number>;
  status: "sending" | "failed";
  createdAt: string;
}

export interface SupportMe {
  actor: SupportActor;
  guest: { name: string | null; phone: string | null } | null;
  ticket: SupportTicket | null;
  unread_count: number;
}

export interface SupportRealtimeConfig {
  enabled: boolean;
  driver?: string;
  key?: string;
  host?: string;
  port?: number;
  scheme?: string;
  auth_endpoint?: string;
}

export interface TicketsPage {
  tickets: SupportTicket[];
  next_cursor: string | null;
  prev_cursor: string | null;
}

export interface MessagesPage {
  messages: SupportMessage[];
  next_cursor: string | null;
  prev_cursor?: string | null;
}
