import type { BridgeEvent } from "./types";
import { DEFAULT_PHONE_CONFIG } from "./types";

export type BridgeListener = (evt: BridgeEvent) => void;

/** Kết nối event-bridge — chỉ nhận DOOR_WRONG / END / CLIP_START / SCENE_ENTER. */
export class EventBridgeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<BridgeListener>();
  private player = "";
  private closed = false;

  connect(player: string): void {
    this.player = player;
    this.closed = false;
    const url = DEFAULT_PHONE_CONFIG.bridgeWsUrl;
    if (!url) return;
    try {
      this.ws = new WebSocket(url);
    } catch {
      return;
    }
    this.ws.addEventListener("open", () => {
      this.ws?.send(
        JSON.stringify({
          type: "hello",
          player,
          token: DEFAULT_PHONE_CONFIG.bridgeToken || undefined,
        }),
      );
    });
    this.ws.addEventListener("message", (ev) => {
      try {
        const msg = JSON.parse(String(ev.data));
        if (msg && msg.t && msg.player) {
          for (const fn of this.listeners) fn(msg as BridgeEvent);
        }
      } catch {
        /* ignore */
      }
    });
    this.ws.addEventListener("close", () => {
      if (!this.closed) {
        window.setTimeout(() => this.connect(this.player), 2500);
      }
    });
  }

  on(fn: BridgeListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  close(): void {
    this.closed = true;
    this.ws?.close();
    this.ws = null;
  }
}
