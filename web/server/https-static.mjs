#!/usr/bin/env node
/**
 * Serve dist/ qua HTTPS (self-signed) cho demo LAN + WebRTC.
 * Proxy /api → lease server. Cert: asterisk/keys nếu có.
 */
import express from "express";
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const dist = path.resolve(__dirname, "../dist");
const PORT = Number(process.env.WEB_HTTPS_PORT || 5443);
const leaseOrigin = process.env.LEASE_ORIGIN || "http://127.0.0.1:8787";

function ensureDevCert() {
  const key = path.join(__dirname, "dev-key.pem");
  const cert = path.join(__dirname, "dev-cert.pem");
  if (fs.existsSync(key) && fs.existsSync(cert)) return { key, cert };
  spawnSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-keyout",
      key,
      "-out",
      cert,
      "-days",
      "30",
      "-subj",
      "/CN=orion-escape-web",
    ],
    { stdio: "inherit" },
  );
  return { key, cert };
}

const keyFile =
  [path.join(root, "asterisk/keys/asterisk.key"), path.join(__dirname, "dev-key.pem")].find((p) =>
    fs.existsSync(p),
  ) || ensureDevCert().key;
const certFile =
  [path.join(root, "asterisk/keys/asterisk.crt"), path.join(__dirname, "dev-cert.pem")].find((p) =>
    fs.existsSync(p),
  ) || ensureDevCert().cert;

if (!fs.existsSync(dist)) {
  console.error("Thieu web/dist — chay: npm run build");
  process.exit(1);
}

const app = express();

app.use("/api", express.raw({ type: "*/*", limit: "32kb" }), async (req, res) => {
  try {
    const url = leaseOrigin + req.originalUrl;
    const headers = {};
    if (req.headers["content-type"]) headers["content-type"] = req.headers["content-type"];
    const init = { method: req.method, headers };
    if (!["GET", "HEAD"].includes(req.method)) {
      init.body = req.body?.length ? req.body : undefined;
    }
    const r = await fetch(url, init);
    const buf = Buffer.from(await r.arrayBuffer());
    res.status(r.status);
    const ct = r.headers.get("content-type");
    if (ct) res.set("content-type", ct);
    res.send(buf);
  } catch (err) {
    res.status(502).json({
      error: "lease_offline",
      message: String(err.message || err),
    });
  }
});

app.use(express.static(dist, { maxAge: "1h", index: "index.html" }));
app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));

https
  .createServer(
    {
      key: fs.readFileSync(keyFile),
      cert: fs.readFileSync(certFile),
    },
    app,
  )
  .listen(PORT, "0.0.0.0", () => {
    console.log(`HTTPS static https://0.0.0.0:${PORT} (cert ${certFile})`);
  });
