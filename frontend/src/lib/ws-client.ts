export type RealtimeEventHandler = (event: {
  event_id: string;
  event_type: string;
  organization_id: string;
  occurred_at: string;
  is_synthetic: boolean;
  payload: Record<string, unknown>;
}) => void;

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";

/**
 * Lightweight authenticated STOMP-over-WebSocket client subscribed strictly
 * to the authenticated tenant topic /topic/org/{organizationId}/events.
 */
export class VykronisRealtimeClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private closedByUser = false;

  connect(accessToken: string, organizationId: string, onEvent: RealtimeEventHandler) {
    this.closedByUser = false;
    if (typeof window === "undefined") return;

    const ws = new WebSocket(WS_URL);
    this.socket = ws;

    ws.onopen = () => {
      const connectFrame = `CONNECT\naccept-version:1.2\nAuthorization:Bearer ${accessToken}\n\n\0`;
      ws.send(connectFrame);
    };

    ws.onmessage = (msg) => {
      const data = String(msg.data || "");
      if (data.startsWith("CONNECTED")) {
        const subFrame = `SUBSCRIBE\nid:sub-org-events\ndestination:/topic/org/${organizationId}/events\n\n\0`;
        ws.send(subFrame);
        return;
      }
      if (data.startsWith("MESSAGE")) {
        const splitIdx = data.indexOf("\n\n");
        if (splitIdx !== -1) {
          const body = data.slice(splitIdx + 2).replace(/\0+$/, "");
          try {
            onEvent(JSON.parse(body));
          } catch {
            // Ignore malformed frames
          }
        }
      }
    };

    ws.onclose = () => {
      if (!this.closedByUser) {
        this.reconnectTimer = setTimeout(() => {
          this.connect(accessToken, organizationId, onEvent);
        }, 5000);
      }
    };
  }

  disconnect() {
    this.closedByUser = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}
