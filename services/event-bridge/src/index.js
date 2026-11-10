import http from "node:http";
import { assertConfig, config } from "./config.js";
import { AmiClient } from "./ami-client.js";
import { PlayerBuffer } from "./buffer.js";
import { WsHub } from "./ws-hub.js";
import { normalizeEscapeEvent } from "./normalize.js";
import { log } from "./log.js";

assertConfig();

const buffer = new PlayerBuffer({
  size: config.bufferSize,
  ttlMs: config.bufferTtlMs,
});

let amiOk = false;

function ingest(evt) {
  buffer.push(evt.player, evt);
  hub.broadcast(evt);
  log.debug("event_out", { t: evt.t, player: evt.player });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/healthz") {
    const body = {
      ok: true,
      ami: amiOk,
      clients: hub?.clientCount ?? 0,
      sim: config.allowSim,
    };
    res.writeHead(amiOk ? 200 : 503, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
    return;
  }

  if (config.allowSim && req.method === "POST" && url.pathname === "/sim/inject") {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 64_000) req.destroy();
    });
    req.on("end", () => {
      try {
        const payload = JSON.parse(raw || "{}");
        const events = Array.isArray(payload.events) ? payload.events : [payload];
        let n = 0;
        for (const e of events) {
          // Cho phép JSON đã chuẩn hoặc giả AMI
          const evt =
            e && e.t && e.player
              ? e
              : normalizeEscapeEvent({
                  Event: "UserEvent",
                  UserEvent: "EscapeEvent",
                  ...e,
                });
          if (!evt) continue;
          if (!evt.ts) evt.ts = Date.now();
          ingest(evt);
          n += 1;
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: true, injected: n }));
      } catch (err) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: String(err.message || err) }));
      }
    });
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

const hub = new WsHub(server, buffer);

const ami = new AmiClient({
  host: config.ami.host,
  port: config.ami.port,
  username: config.ami.username,
  secret: config.ami.secret,
  onEvent: ingest,
  onConnection: (ok) => {
    amiOk = ok;
  },
});

server.listen(config.httpPort, "0.0.0.0", () => {
  log.info("bridge_listen", { port: config.httpPort, ws: "/ws/events" });
  ami.start();
});

function shutdown() {
  log.info("bridge_shutdown");
  ami.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
