import type { BridgeEvent, PhoneConfig } from "./types";
import { DEFAULT_PHONE_CONFIG } from "./types";

export type BridgeListener = (evt: BridgeEvent) => void;

/** Kết nối event-bridge — chỉ nhận DOOR_WRONG / END / CLIP_START / SCENE_ENTER. */
export class EventBridgeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<BridgeListener>();
  private player = "";
  private closed = false;
  private retryTimer: number | null = null;

  constructor(
    private readonly config: Pick<
      PhoneConfig,
      "bridgeWsUrl" | "bridgeToken"
    > = DEFAULT_PHONE_CONFIG,
  ) {}

  connect(player: string): void {
    if (this.retryTimer !== null) window.clearTimeout(this.retryTimer);
    this.retryTimer = null;
    const previous = this.ws;
    this.ws = null;
    previous?.close();
    this.player = player;
    this.closed = false;
    const url = this.config.bridgeWsUrl;
    if (!url) return;
    try {
      this.ws = new WebSocket(url);
    } catch {
      return;
    }
    const socket = this.ws;
    socket.addEventListener("open", () => {
      if (this.closed || this.ws !== socket) return;
      socket.send(
        JSON.stringify({
          hello: { player, token: this.config.bridgeToken },
        }),
      );
    });
    socket.addEventListener("message", (ev) => {
      if (this.closed || this.ws !== socket) return;
      try {
        const msg = JSON.parse(String(ev.data));
        if (
          msg &&
          ["SCENE_ENTER", "CLIP_START", "DOOR_WRONG", "END"].includes(msg.t) &&
          msg.player === this.player
        ) {
          for (const fn of this.listeners) fn(msg as BridgeEvent);
        }
      } catch {
        /* ignore */
      }
    });
    socket.addEventListener("close", () => {
      if (!this.closed && this.ws === socket) {
        this.retryTimer = window.setTimeout(() => {
          this.retryTimer = null;
          if (!this.closed) this.connect(this.player);
        }, 2500);
      }
    });
  }

  on(fn: BridgeListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  close(): void {
    this.closed = true;
    if (this.retryTimer !== null) window.clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.ws?.close();
    this.ws = null;
  }
}
