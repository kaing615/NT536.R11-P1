/**
 * Lease tài khoản WebRTC sv01..sv20 — thu hồi khi heartbeat hết hạn / đóng tab.
 * Không publish password qua log.
 */
import http from "node:http";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.LEASE_PORT || 8790);
const TTL_MS = Number(process.env.LEASE_TTL_MS || 90_000);
const TOKEN = process.env.LEASE_TOKEN || "";

const accounts = JSON.parse(
  readFileSync(join(__dirname, "..", "accounts.json"), "utf8"),
).accounts;

/** @type {Map<string, { accountId: string, expires: number, clientId: string }>} */
const leases = new Map();
/** accountId → leaseId */
const byAccount = new Map();

function json(res, code, body) {
  res.writeHead(code, {
    "content-type": "application/json",
    "access-control-allow-origin": process.env.LEASE_CORS || "*",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  });
  res.end(JSON.stringify(body));
}

function auth(req) {
  if (!TOKEN) return true;
  const h = req.headers.authorization || "";
  return h === `Bearer ${TOKEN}`;
}

function sweep() {
  const now = Date.now();
  for (const [id, L] of leases) {
    if (L.expires < now) {
      byAccount.delete(L.accountId);
      leases.delete(id);
    }
  }
}

function pickFree() {
  sweep();
  const free = accounts.filter((a) => !byAccount.has(a.id));
  if (!free.length) return null;
  return free[Math.floor(Math.random() * free.length)];
}

const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    json(res, 204, {});
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/healthz") {
    sweep();
    json(res, 200, {
      ok: true,
      free: accounts.length - byAccount.size,
      total: accounts.length,
    });
    return;
  }

  if (!auth(req)) {
    json(res, 401, { error: "unauthorized", message: "Thiếu hoặc sai token lease." });
    return;
  }

  if (req.method === "POST" && url.pathname === "/lease") {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 4096) req.destroy();
    });
    req.on("end", () => {
      let clientId = "anon";
      try {
        clientId = JSON.parse(raw || "{}").clientId || clientId;
      } catch {
        /* ignore */
      }
      const acc = pickFree();
      if (!acc) {
        json(res, 503, {
          error: "pool_exhausted",
          message: "Hết tài khoản rảnh (sv01–sv20). Thử lại sau.",
        });
        return;
      }
      const leaseId = randomBytes(16).toString("hex");
      const expires = Date.now() + TTL_MS;
      leases.set(leaseId, { accountId: acc.id, expires, clientId });
      byAccount.set(acc.id, leaseId);
      json(res, 200, {
        leaseId,
        expires,
        account: {
          id: acc.id,
          webrtcUser: acc.webrtcUser,
          password: acc.password,
          callerId: acc.callerId,
          displayName: acc.displayName,
          wssUrl: acc.wssUrl,
          sipDomain: acc.sipDomain,
        },
      });
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/lease/heartbeat") {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
    });
    req.on("end", () => {
      try {
        const { leaseId } = JSON.parse(raw || "{}");
        const L = leases.get(leaseId);
        if (!L) {
          json(res, 404, { error: "not_found", message: "Lease không còn hiệu lực." });
          return;
        }
        L.expires = Date.now() + TTL_MS;
        json(res, 200, { ok: true, expires: L.expires });
      } catch (e) {
        json(res, 400, { error: String(e.message || e) });
      }
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/lease/release") {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
    });
    req.on("end", () => {
      try {
        const { leaseId } = JSON.parse(raw || "{}");
        const L = leases.get(leaseId);
        if (L) {
          byAccount.delete(L.accountId);
          leases.delete(leaseId);
        }
        json(res, 200, { ok: true });
      } catch (e) {
        json(res, 400, { error: String(e.message || e) });
      }
    });
    return;
  }

  json(res, 404, { error: "not_found" });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(JSON.stringify({ msg: "lease_listen", port: PORT, accounts: accounts.length }));
});
