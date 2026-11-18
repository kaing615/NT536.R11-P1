import { config } from "./config.js";

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const cur = LEVELS[config.logLevel] ?? 2;

function emit(level, msg, extra) {
  if ((LEVELS[level] ?? 99) > cur) return;
  const line = {
    ts: new Date().toISOString(),
    level,
    msg,
    ...(extra && typeof extra === "object" ? redact(extra) : {}),
  };
  const out = level === "error" ? console.error : console.log;
  out(JSON.stringify(line));
}

function redact(obj) {
  const copy = { ...obj };
  for (const k of Object.keys(copy)) {
    if (/secret|token|password|authorization/i.test(k)) {
      copy[k] = "[redacted]";
    }
  }
  return copy;
}

export const log = {
  error: (msg, extra) => emit("error", msg, extra),
  warn: (msg, extra) => emit("warn", msg, extra),
  info: (msg, extra) => emit("info", msg, extra),
  debug: (msg, extra) => emit("debug", msg, extra),
};
