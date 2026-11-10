#!/usr/bin/env node
/**
 * Sinh web/public/accounts.json từ accounts.csv.
 * Chỉ giữ pool sv01..sv20 (webrtc_user *w). Không thêm tài khoản ngoài pool.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = path.join(root, "accounts.csv");
const outPath = path.join(root, "web", "public", "accounts.json");
const cfgPath = path.join(root, "web", "public", "config.json");

if (!fs.existsSync(csvPath)) {
  console.error("Thieu accounts.csv — chay ./scripts/gen-accounts.sh truoc.");
  process.exit(1);
}

const lines = fs.readFileSync(csvPath, "utf8").trim().split(/\r?\n/);
const header = lines.shift().split(",");
const idx = Object.fromEntries(header.map((h, i) => [h.trim(), i]));

const accounts = [];
for (const line of lines) {
  if (!line.trim()) continue;
  const cols = line.split(",");
  const soft = cols[idx.softphone_user]?.trim();
  const webrtc = cols[idx.webrtc_user]?.trim();
  const password = cols[idx.password]?.trim();
  if (!/^sv(0[1-9]|1[0-9]|20)$/.test(soft || "")) {
    console.error("Bo qua / tu choi dong ngoai pool:", soft);
    continue;
  }
  if (!/^sv(0[1-9]|1[0-9]|20)w$/.test(webrtc || "")) {
    console.error("webrtc_user khong hop le:", webrtc);
    process.exit(1);
  }
  accounts.push({
    softphone_user: soft,
    user: webrtc,
    password,
    callerid: soft,
  });
}

if (accounts.length < 1 || accounts.length > 20) {
  console.error("Pool phai co 1..20 tai khoan, got", accounts.length);
  process.exit(1);
}

const payload = {
  generated_at: new Date().toISOString(),
  pool: "sv01..sv20",
  note: "Chi pool WebRTC [escape]. Credential client = rui ro demo — xem docs/WEB.md.",
  accounts,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", { mode: 0o600 });
fs.chmodSync(outPath, 0o600);

if (!fs.existsSync(cfgPath)) {
  fs.writeFileSync(
    cfgPath,
    JSON.stringify(
      {
        wssUrl: "",
        sipDomain: "",
        useLease: true,
        iceServers: [],
      },
      null,
      2,
    ) + "\n",
  );
}

console.log(`Wrote ${outPath} (${accounts.length} accounts)`);
