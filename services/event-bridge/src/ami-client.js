/**
 * AMI client trên net.Socket — Login Events: user, reconnect backoff+jitter.
 *
 * Ghi chú xác minh (đã kiểm ở bước 1): Login với `Events: user` nhận UserEvent.
 * Một số tài liệu cũ ghi `Events: on` — trên Asterisk 20 dùng `user` (hoặc danh sách
 * privilege). Kiểm tra: ami-watch-userevent.sh + originate.
 */
import net from "node:net";
import { AmiParser, formatAction } from "./ami-parser.js";
import { normalizeEscapeEvent } from "./normalize.js";
import { log } from "./log.js";

export class AmiClient {
  /**
   * @param {object} opts
   * @param {string} opts.host
   * @param {number} opts.port
   * @param {string} opts.username
   * @param {string} opts.secret
   * @param {(evt: object) => void} opts.onEvent
   * @param {(ok: boolean) => void} [opts.onConnection]
   */
  constructor(opts) {
    this.host = opts.host;
    this.port = opts.port;
    this.username = opts.username;
    this.secret = opts.secret;
    this.onEvent = opts.onEvent;
    this.onConnection = opts.onConnection || (() => {});
    this._socket = null;
    this._parser = new AmiParser();
    this._stopped = false;
    this._authed = false;
    this._attempt = 0;
    this._pingTimer = null;
    this.connected = false;
  }

  start() {
    this._stopped = false;
    this._connect();
  }

  stop() {
    this._stopped = true;
    this._clearPing();
    if (this._socket) {
      this._socket.destroy();
      this._socket = null;
    }
    this.connected = false;
    this._authed = false;
    this.onConnection(false);
  }

  _connect() {
    if (this._stopped) return;
    this._parser.reset();
    this._authed = false;
    const socket = net.createConnection({ host: this.host, port: this.port });
    this._socket = socket;

    socket.setKeepAlive(true, 15_000);
    socket.setTimeout(60_000);

    socket.on("connect", () => {
      log.info("ami_tcp_connected", { host: this.host, port: this.port });
      // Banner AMI thường tới trước Login — chờ data rồi login
      socket.write(
        formatAction({
          Action: "Login",
          Username: this.username,
          Secret: this.secret,
          Events: "user",
        }),
      );
    });

    socket.on("data", (chunk) => {
      const frames = this._parser.push(chunk);
      for (const frame of frames) this._handleFrame(frame);
    });

    socket.on("timeout", () => {
      log.warn("ami_socket_timeout");
      socket.destroy();
    });

    socket.on("error", (err) => {
      log.warn("ami_socket_error", { err: String(err.message || err) });
    });

    socket.on("close", () => {
      this._clearPing();
      this.connected = false;
      this._authed = false;
      this.onConnection(false);
      log.warn("ami_disconnected");
      this._scheduleReconnect();
    });
  }

  _handleFrame(frame) {
    if (frame.Response === "Success" && /Authentication accepted/i.test(frame.Message || "")) {
      this._authed = true;
      this.connected = true;
      this._attempt = 0;
      this.onConnection(true);
      log.info("ami_authenticated");
      this._startPing();
      return;
    }
    if (frame.Response === "Error") {
      log.error("ami_login_error", { message: frame.Message || "" });
      this._socket?.destroy();
      return;
    }
    if (frame.Event === "UserEvent") {
      const evt = normalizeEscapeEvent(frame);
      if (evt) this.onEvent(evt);
    }
  }

  _startPing() {
    this._clearPing();
    // AMI không có Ping chuẩn mọi bản — dùng Action: Ping nếu có; bỏ qua lỗi.
    this._pingTimer = setInterval(() => {
      if (!this._socket || this._socket.destroyed || !this._authed) return;
      try {
        this._socket.write(formatAction({ Action: "Ping" }));
      } catch {
        /* ignore */
      }
    }, 30_000);
  }

  _clearPing() {
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
  }

  _scheduleReconnect() {
    if (this._stopped) return;
    this._attempt += 1;
    const base = Math.min(30_000, 500 * 2 ** Math.min(this._attempt, 6));
    const jitter = Math.floor(Math.random() * 400);
    const delay = base + jitter;
    log.info("ami_reconnect_scheduled", { attempt: this._attempt, delayMs: delay });
    setTimeout(() => this._connect(), delay);
  }
}
