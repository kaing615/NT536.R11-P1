import http from "node:http";
import { randomBytes } from "node:crypto";

/** Per-process classroom pool; clock injection keeps expiry tests deterministic. */
export function createLeaseServer({ accounts, ttlMs = 90_000, token = "", cors = "*", now = Date.now }) {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) throw new Error("LEASE_TTL_MS must be positive");
  const leases = new Map();
  const byAccount = new Map();
  const sweep = () => {
    for (const [id, lease] of leases) {
      if (lease.expires <= now()) {
        byAccount.delete(lease.accountId);
        leases.delete(id);
      }
    }
  };
  const json = (res, code, body) => {
    res.writeHead(code, {
      "content-type": "application/json",
      "cache-control": "no-store",
      "access-control-allow-origin": cors,
      "access-control-allow-headers": "content-type, authorization",
      "access-control-allow-methods": "GET,POST,OPTIONS",
    });
    res.end(code === 204 ? undefined : JSON.stringify(body));
  };
  const server = http.createServer((req, res) => {
    sweep();
    let path;
    try { path = new URL(req.url || "/", "http://localhost").pathname; }
    catch { return json(res, 400, { error: "invalid_path" }); }
    if (req.method === "OPTIONS") return json(res, 204, {});
    if (req.method === "GET" && path === "/healthz") {
      return json(res, 200, { ok: true, free: accounts.length - byAccount.size, total: accounts.length });
    }
    if (token && req.headers.authorization !== `Bearer ${token}`) {
      return json(res, 401, { error: "unauthorized", message: "Thiếu hoặc sai token lease." });
    }
    if (req.method !== "POST" || !["/lease", "/lease/heartbeat", "/lease/release"].includes(path)) {
      return json(res, 404, { error: "not_found" });
    }
    let size = 0;
    const chunks = [];
    let rejected = false;
    req.on("error", () => { rejected = true; });
    req.on("data", chunk => {
      if (rejected) return;
      size += chunk.length;
      if (size > 4096) {
        rejected = true;
        chunks.length = 0;
        json(res, 413, { error: "body_too_large" });
      } else chunks.push(chunk);
    });
    req.on("end", () => {
      if (rejected) return;
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
      catch { return json(res, 400, { error: "invalid_json" }); }
      if (!body || typeof body !== "object" || Array.isArray(body)) return json(res, 400, { error: "invalid_body" });
      // A slow request may have crossed the TTL while its body was arriving.
      sweep();
      if (path === "/lease") {
        if (body.clientId !== undefined && (typeof body.clientId !== "string" || !body.clientId.trim() || body.clientId.length > 128)) {
          return json(res, 400, { error: "invalid_client_id" });
        }
        const free = accounts.filter(a => !byAccount.has(a.id));
        if (!free.length) return json(res, 503, { error: "pool_exhausted", message: "Hết tài khoản rảnh. Thử lại sau." });
        const account = free[Math.floor(Math.random() * free.length)];
        const leaseId = randomBytes(16).toString("hex");
        const expires = now() + ttlMs;
        leases.set(leaseId, { accountId: account.id, expires, clientId: body.clientId ?? "anon" });
        byAccount.set(account.id, leaseId);
        const { id, webrtcUser, password, callerId, displayName, wssUrl, sipDomain } = account;
        return json(res, 200, { leaseId, expires, account: { id, webrtcUser, password, callerId, displayName, wssUrl, sipDomain } });
      }
      if (typeof body.leaseId !== "string" || !/^[a-f0-9]{32}$/.test(body.leaseId)) {
        return json(res, 400, { error: "invalid_lease_id" });
      }
      const lease = leases.get(body.leaseId);
      if (path === "/lease/heartbeat") {
        if (!lease) return json(res, 404, { error: "not_found", message: "Lease không còn hiệu lực." });
        lease.expires = now() + ttlMs;
        return json(res, 200, { ok: true, expires: lease.expires });
      }
      if (lease) {
        byAccount.delete(lease.accountId);
        leases.delete(body.leaseId);
      }
      return json(res, 200, { ok: true });
    });
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 10_000;
  return server;
}
