import { SUPPORT_API_ORIGIN } from "./config";
import { actorHeaders } from "./api";
import type { SupportMessage, SupportRealtimeConfig, SupportTicket } from "./types";

export interface RealtimeHandlers {
  onMessage: (message: SupportMessage) => void;
  onTicket: (ticket: SupportTicket) => void;
  onRead: (payload: { reader_role?: string; last_read_message_id?: number }) => void;
  onConnection: (connected: boolean) => void;
}

export interface RealtimeConnection {
  disconnect: () => void;
}

/**
 * Subscribes to `private-support.ticket.{id}` over Laravel Reverb (Pusher protocol).
 * Returns null when realtime is off or the libraries can't load: the caller polls instead.
 */
export async function connectRealtime(
  config: SupportRealtimeConfig,
  ticketId: number,
  handlers: RealtimeHandlers,
): Promise<RealtimeConnection | null> {
  if (!config.enabled || !config.key || !config.host || !config.auth_endpoint) return null;

  const [{ default: Echo }, { default: Pusher }] = await Promise.all([import("laravel-echo"), import("pusher-js")]);

  const authUrl = config.auth_endpoint.startsWith("http") ? config.auth_endpoint : `${SUPPORT_API_ORIGIN}${config.auth_endpoint}`;
  const port = config.port ?? (config.scheme === "https" ? 443 : 80);

  const echo = new Echo({
    broadcaster: "reverb",
    Pusher,
    key: config.key,
    wsHost: config.host,
    wsPort: port,
    wssPort: port,
    forceTLS: config.scheme === "https",
    enabledTransports: ["ws", "wss"],
    authorizer: (channel: { name: string }) => ({
      authorize: (socketId: string, callback: (error: Error | null, data: unknown) => void) => {
        fetch(authUrl, {
          method: "POST",
          headers: {
            ...actorHeaders("auto"),
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
          credentials: "omit",
        })
          .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`auth ${response.status}`))))
          // `{ "auth": "..." }`, not wrapped in "data"
          .then((data) => callback(null, data))
          .catch((error) => callback(error as Error, null));
      },
    }),
  } as never) as unknown as {
    private: (name: string) => {
      listen: (event: string, cb: (payload: never) => void) => unknown;
    };
    leave: (name: string) => void;
    disconnect: () => void;
    connector: { pusher?: { connection?: { bind: (event: string, cb: () => void) => void; state?: string } } };
  };

  const channelName = `support.ticket.${ticketId}`;
  const channel = echo.private(channelName);
  // The leading dot in each event name is required.
  channel.listen(".support.message.created", ((payload: SupportMessage) => handlers.onMessage(payload)) as never);
  channel.listen(".support.ticket.updated", ((payload: SupportTicket) => handlers.onTicket(payload)) as never);
  channel.listen(".support.messages.read", ((payload: { reader_role?: string; last_read_message_id?: number }) =>
    handlers.onRead(payload)) as never);

  const connection = echo.connector?.pusher?.connection;
  if (connection) {
    connection.bind("connected", () => handlers.onConnection(true));
    connection.bind("disconnected", () => handlers.onConnection(false));
    connection.bind("unavailable", () => handlers.onConnection(false));
    connection.bind("failed", () => handlers.onConnection(false));
    connection.bind("error", () => handlers.onConnection(false));
    if (connection.state === "connected") handlers.onConnection(true);
  }

  return {
    disconnect: () => {
      try {
        echo.leave(channelName);
        echo.disconnect();
      } catch {
        // already closed
      }
    },
  };
}
