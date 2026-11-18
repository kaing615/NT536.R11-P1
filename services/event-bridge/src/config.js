/** Cấu hình từ môi trường — không log secret/token. */

function intEnv(name, fallback) {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const config = {
  httpPort: intEnv("BRIDGE_HTTP_PORT", 8788),
  ami: {
    host: process.env.AMI_HOST || "asterisk",
    port: intEnv("AMI_PORT", 5038),
    username: process.env.AMI_USERNAME || "bridge",
    secret: process.env.AMI_SECRET || "",
  },
  /** Token cố định cho hello (chế độ cơ bản). */
  bridgeToken: process.env.BRIDGE_TOKEN || "",
  /** Origin cho phép (CSV). Rỗng = cho mọi origin (chỉ LAN demo — siết ở prod). */
  allowedOrigins: (process.env.BRIDGE_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  maxConnectionsPerPlayer: intEnv("BRIDGE_MAX_CONN_PLAYER", 3),
  maxConnectionsPerIp: intEnv("BRIDGE_MAX_CONN_IP", 20),
  clientMsgRatePerMin: intEnv("BRIDGE_CLIENT_MSG_RATE", 60),
  idleMs: intEnv("BRIDGE_IDLE_MS", 15 * 60 * 1000),
  bufferSize: intEnv("BRIDGE_BUFFER_SIZE", 20),
  bufferTtlMs: intEnv("BRIDGE_BUFFER_TTL_MS", 60_000),
  allowSim: process.env.ALLOW_SIM === "1" || process.env.ALLOW_SIM === "true",
  logLevel: process.env.LOG_LEVEL || "info",
};

export function assertConfig() {
  if (!config.ami.secret) {
    throw new Error("AMI_SECRET bắt buộc");
  }
  if (!config.bridgeToken) {
    throw new Error("BRIDGE_TOKEN bắt buộc (token hello phía client)");
  }
}
