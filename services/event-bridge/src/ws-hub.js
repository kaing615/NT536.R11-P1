/**
 * WebSocket hub — hello {player, token}, đẩy sự kiện theo player.
 */
import { WebSocketServer } from "ws";
import { config } from "./config.js";
import { isPoolPlayer } from "./normalize.js";
import { log } from "./log.js";

export class WsHub {
  /**
   * @param {import('node:http').Server} server
   * @param {import('./buffer.js').PlayerBuffer} buffer
   */
  constructor(server, buffer) {
    this.buffer = buffer;
    this.wss = new WebSocketServer({ server, path: "/ws/events", maxPayload: 4096 });
    /** @type {Map<string, Set<import('ws').WebSocket>>} */
    this.byPlayer = new Map();
    /** @type {Map<string, number>} */
    this.ipCounts = new Map();
    this.clientCount = 0;

    this.wss.on("connection", (ws, req) => this._onConnection(ws, req));
  }

  /**
   * @param {object} evt
   */
  broadcast(evt) {
    const set = this.byPlayer.get(evt.player);
    if (!set || !set.size) return;
    const raw = JSON.stringify(evt);
    for (const ws of set) {
      if (ws.readyState === 1) ws.send(raw);
    }
  }

  _onConnection(ws, req) {
    // Invalid or oversized frames are connection errors, not process errors.
    ws.on("error", () => ws.terminate());
    const ip = clientIp(req);
    const origin = req.headers.origin || "";
    if (!originAllowed(origin)) {
      log.warn("ws_origin_denied", { origin, ip });
      ws.close(1008, "origin");
      return;
    }
    const ipCount = this.ipCounts.get(ip) || 0;
    if (ipCount >= config.maxConnectionsPerIp) {
      log.warn("ws_ip_limit", { ip });
      ws.close(1008, "ip_limit");
      return;
    }

    /** @type {{ player?: string, msgCount: number, windowStart: number, idleTimer?: NodeJS.Timeout }} */
    const state = { msgCount: 0, windowStart: Date.now() };
    this.ipCounts.set(ip, ipCount + 1);
    this.clientCount += 1;

    const bumpIdle = () => {
      if (state.idleTimer) clearTimeout(state.idleTimer);
      state.idleTimer = setTimeout(() => {
        ws.close(1000, "idle");
      }, config.idleMs);
    };
    bumpIdle();

    ws.on("message", (data) => {
      bumpIdle();
      const now = Date.now();
      if (now - state.windowStart > 60_000) {
        state.windowStart = now;
        state.msgCount = 0;
      }
      state.msgCount += 1;
      if (state.msgCount > config.clientMsgRatePerMin) {
        ws.close(1008, "rate");
        return;
      }
      let msg;
      try {
        msg = JSON.parse(String(data));
      } catch {
        ws.close(1008, "bad_json");
        return;
      }
      if (!msg || typeof msg !== "object" || Array.isArray(msg)) {
        ws.close(1008, "bad_message");
        return;
      }
      if (msg.hello && typeof msg.hello === "object" && !Array.isArray(msg.hello)) {
        this._handleHello(ws, state, ip, msg.hello);
      }
    });

    ws.on("close", () => {
      if (state.idleTimer) clearTimeout(state.idleTimer);
      this.clientCount = Math.max(0, this.clientCount - 1);
      const remaining = Math.max(0, (this.ipCounts.get(ip) || 1) - 1);
      if (remaining) this.ipCounts.set(ip, remaining);
      else this.ipCounts.delete(ip);
      if (state.player) {
        const set = this.byPlayer.get(state.player);
        if (set) {
          set.delete(ws);
          if (!set.size) this.byPlayer.delete(state.player);
        }
      }
    });
  }

  _handleHello(ws, state, ip, hello) {
    const player = String(hello.player || "");
    const token = String(hello.token || "");
    if (!isPoolPlayer(player)) {
      ws.send(JSON.stringify({ error: "player_invalid" }));
      ws.close(1008, "player");
      return;
    }
    if (token !== config.bridgeToken) {
      log.warn("ws_bad_token", { player, ip });
      ws.send(JSON.stringify({ error: "token_invalid" }));
      ws.close(1008, "token");
      return;
    }
    const set = this.byPlayer.get(player) || new Set();
    if (!set.has(ws) && set.size >= config.maxConnectionsPerPlayer) {
      ws.send(JSON.stringify({ error: "player_conn_limit" }));
      ws.close(1008, "player_limit");
      return;
    }
    // Đổi player nếu hello lại
    if (state.player && state.player !== player) {
      const old = this.byPlayer.get(state.player);
      old?.delete(ws);
    }
    state.player = player;
    set.add(ws);
    this.byPlayer.set(player, set);

    const scene = this.buffer.latestSceneEnter(player);
    ws.send(
      JSON.stringify({
        ok: true,
        player,
        resumed: scene || null,
      }),
    );
    if (scene) ws.send(JSON.stringify(scene));
    log.info("ws_hello_ok", { player, ip });
  }
}

function clientIp(req) {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.length) return xf.split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function originAllowed(origin) {
  if (!config.allowedOrigins.length) return true;
  if (!origin) return false;
  return config.allowedOrigins.includes(origin);
}
