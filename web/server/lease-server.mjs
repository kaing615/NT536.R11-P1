#!/usr/bin/env node
/**
 * Lease pool sv01w..sv20w — tránh hai tab chung một tài khoản WebRTC.
 * Đọc accounts.csv (server-side). Client nhận user/password theo phiên.
 */
import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const csvPath = process.env.ACCOUNTS_CSV || path.join(root, "accounts.csv");
const logPath =
  process.env.ESCAPE_LOG || path.join(root, "asterisk", "runtime", "escape.log");
const PORT = Number(process.env.LEASE_PORT || 8787);
const TTL_MS = Number(process.env.LEASE_TTL_MS || 5 * 60 * 1000);

function loadPool() {
  if (!fs.existsSync(csvPath)) {
    throw new Error(`Thieu ${csvPath}`);
  }
  const lines = fs.readFileSync(csvPath, "utf8").trim().split(/\r?\n/);
  const header = lines.shift().split(",");
  const idx = Object.fromEntries(header.map((h, i) => [h.trim(), i]));
  const pool = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const c = line.split(",");
    const soft = c[idx.softphone_user]?.trim();
    const user = c[idx.webrtc_user]?.trim();
    const password = c[idx.password]?.trim();
    if (!/^sv(0[1-9]|1[0-9]|20)$/.test(soft)) continue;
    if (!/^sv(0[1-9]|1[0-9]|20)w$/.test(user)) continue;
    pool.push({ softphone_user: soft, user, password, callerid: soft });
  }
  if (!pool.length) throw new Error("Pool rong");
  return pool;
}

const pool = loadPool();
/** @type {Map<string, { user: string, expires: number, account: object }>} */
const leases = new Map();
/** user -> leaseId */
const byUser = new Map();

function sweep() {
  const now = Date.now();
  for (const [id, lease] of leases) {
    if (lease.expires <= now) {
      byUser.delete(lease.user);
      leases.delete(id);
    }
  }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "8kb" }));

app.get("/api/health", (_req, res) => {
  sweep();
  res.json({
    ok: true,
    pool: pool.length,
    free: pool.length - byUser.size,
    leased: byUser.size,
  });
});

app.post("/api/lease", (req, res) => {
  sweep();
  const free = pool.find((a) => !byUser.has(a.user));
  if (!free) {
    return res.status(503).json({
      error: "het_tai_khoan",
      message:
        "Hết tài khoản rảnh trong pool sv01..sv20. Đợi người khác cúp máy / đóng tab, rồi thử lại.",
    });
  }
  const id = randomUUID();
  const expires = Date.now() + TTL_MS;
  leases.set(id, { user: free.user, expires, account: free });
  byUser.set(free.user, id);
  res.json({
    leaseId: id,
    expiresAt: new Date(expires).toISOString(),
    ttlMs: TTL_MS,
    account: {
      user: free.user,
      password: free.password,
      softphone_user: free.softphone_user,
      callerid: free.callerid,
    },
  });
});

app.post("/api/lease/:id/heartbeat", (req, res) => {
  sweep();
  const lease = leases.get(req.params.id);
  if (!lease) {
    return res.status(404).json({ error: "lease_het_han", message: "Phiên thuê đã hết hoặc không tồn tại." });
  }
  lease.expires = Date.now() + TTL_MS;
  res.json({ ok: true, expiresAt: new Date(lease.expires).toISOString() });
});

function releaseLease(id, res) {
  const lease = leases.get(id);
  if (lease) {
    byUser.delete(lease.user);
    leases.delete(id);
  }
  res.status(204).end();
}

app.delete("/api/lease/:id", (req, res) => releaseLease(req.params.id, res));
app.post("/api/lease/:id/release", (req, res) => releaseLease(req.params.id, res));

app.get("/api/stats", (_req, res) => {
  let raw = "";
  const candidates = [
    logPath,
    "/var/log/asterisk/escape.log",
    path.join(root, "asterisk", "runtime", "escape.log"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      raw = fs.readFileSync(p, "utf8");
      break;
    }
  }
  if (!raw) {
    return res.json({
      available: false,
      message: "Chưa có escape.log (endpoint đọc-chỉ). Chạy game rồi mount/log path.",
      plays: 0,
      endings: {},
    });
  }
  const lines = raw.trim().split(/\n/).filter(Boolean);
  const endings = { END_WIN: 0, END_ALARM: 0, END_POLICE: 0 };
  let resets = 0;
  for (const line of lines) {
    const parts = line.split("|");
    const evt = parts[3] || parts[2] || "";
    if (evt === "RESET") resets += 1;
    if (evt in endings) endings[evt] += 1;
  }
  const endingTotal = endings.END_WIN + endings.END_ALARM + endings.END_POLICE;
  res.json({
    available: true,
    plays: resets || endingTotal,
    endings,
    rates: endingTotal
      ? {
          win: endings.END_WIN / endingTotal,
          alarm: endings.END_ALARM / endingTotal,
          police: endings.END_POLICE / endingTotal,
        }
      : null,
    lines: lines.length,
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Lease server http://0.0.0.0:${PORT} pool=${pool.length}`);
});
