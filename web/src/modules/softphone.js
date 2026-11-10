/**
 * Softphone WebRTC — SIP.js 0.21.2
 * DTMF: session.sessionDescriptionHandler.sendDtmf() → RTCRtpSender.dtmf (RFC 4733).
 */
import {
  UserAgent,
  Registerer,
  Inviter,
  SessionState,
  RegistererState,
} from "sip.js";
import { ErrorCode, renderError, clearError, isSecureContextOk } from "./errors.js";
import { createVisualizer } from "./visualizer.js";

const STATE_ICONS = {
  idle: "/icons/state-idle.svg",
  connecting: "/icons/state-connecting.svg",
  registered: "/icons/state-registered.svg",
  ringing: "/icons/state-ringing.svg",
  talking: "/icons/state-talking.svg",
  ended: "/icons/state-ended.svg",
  error: "/icons/state-error.svg",
};

const STATE_LABELS = {
  idle: "Chưa kết nối",
  connecting: "Đang kết nối…",
  registered: "Đã đăng ký",
  ringing: "Đang đổ chuông…",
  talking: "Đang nói chuyện",
  ended: "Đã kết thúc",
  error: "Lỗi",
};

export function createSoftphone(ui) {
  const viz = createVisualizer(ui.canvas);
  let config = { wssUrl: "", sipDomain: "", useLease: true, iceServers: [] };
  let ua = null;
  let registerer = null;
  let session = null;
  let leaseId = null;
  let account = null;
  let heartbeat = null;
  let callStartedAt = 0;
  let timerId = 0;
  let dial = "0";
  let status = "idle";

  function setStatus(next, meta = "") {
    status = next;
    ui.statusIcon.src = STATE_ICONS[next] || STATE_ICONS.idle;
    ui.statusLabel.textContent = STATE_LABELS[next] || next;
    ui.statusMeta.textContent = meta || defaultMeta(next);
    ui.btnConnect.disabled = next === "connecting";
    ui.btnCall.disabled = !(next === "registered" || next === "ended");
    ui.btnHangup.disabled = !(next === "ringing" || next === "talking");
    if (ui.pbxLamp) {
      ui.pbxLamp.className = "pbx-lamp";
      if (next === "registered" || next === "talking") ui.pbxLamp.classList.add("on");
      else if (next === "connecting" || next === "ringing") ui.pbxLamp.classList.add("warn");
      else if (next === "error") ui.pbxLamp.classList.add("err");
    }
  }

  function defaultMeta(s) {
    switch (s) {
      case "registered":
        return "Sẵn sàng gọi nội bộ 0 / 100–103 / 113";
      case "talking":
        return "Trong cuộc gọi — bấm số để gửi DTMF (RFC 4733)";
      case "ended":
        return "Cuộc gọi đã cúp. Có thể gọi tiếp.";
      default:
        return ui.statusMeta.textContent;
    }
  }

  function showDemoFallback(show) {
    ui.demoFallback.hidden = !show;
  }

  function updateDial() {
    ui.dialValue.textContent = dial || "—";
  }

  function setDial(value) {
    dial = String(value).replace(/[^\d*#]/g, "").slice(0, 16);
    updateDial();
  }

  function appendDigit(d) {
    if (status === "talking" && session) {
      sendDtmf(d);
      return;
    }
    setDial(dial + d);
  }

  function tickTimer() {
    if (!callStartedAt) {
      ui.callTimer.textContent = "00:00";
      return;
    }
    const sec = Math.floor((Date.now() - callStartedAt) / 1000);
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    ui.callTimer.textContent = `${m}:${s}`;
  }

  function startTimer() {
    callStartedAt = Date.now();
    tickTimer();
    timerId = window.setInterval(tickTimer, 500);
  }

  function stopTimer() {
    window.clearInterval(timerId);
    timerId = 0;
    callStartedAt = 0;
    tickTimer();
  }

  function resolveHostConfig(cfg) {
    const host = window.location.hostname || "127.0.0.1";
    const wssUrl = cfg.wssUrl?.trim() || `wss://${host}:8089/ws`;
    const sipDomain = cfg.sipDomain?.trim() || host;
    return { ...cfg, wssUrl, sipDomain };
  }

  async function loadConfig() {
    const res = await fetch("/config.json", { cache: "no-store" });
    if (res.ok) config = resolveHostConfig(await res.json());
    else config = resolveHostConfig(config);
  }

  async function acquireAccount() {
    if (config.useLease) {
      try {
        const res = await fetch("/api/lease", { method: "POST" });
        if (res.status === 503) {
          throw Object.assign(new Error("het_tai_khoan"), { code: ErrorCode.NO_ACCOUNT });
        }
        if (res.ok) {
          const data = await res.json();
          leaseId = data.leaseId;
          startHeartbeat();
          return data.account;
        }
      } catch (err) {
        if (err.code === ErrorCode.NO_ACCOUNT) throw err;
        // lease offline → fallback random
      }
    }
    const res = await fetch("/accounts.json", { cache: "no-store" });
    if (!res.ok) {
      throw Object.assign(new Error("missing accounts.json"), { code: ErrorCode.NO_ACCOUNT });
    }
    const data = await res.json();
    const list = (data.accounts || []).filter((a) => /^sv(0[1-9]|1[0-9]|20)w$/.test(a.user));
    if (!list.length) {
      throw Object.assign(new Error("empty pool"), { code: ErrorCode.NO_ACCOUNT });
    }
    return list[Math.floor(Math.random() * list.length)];
  }

  function startHeartbeat() {
    stopHeartbeat();
    if (!leaseId) return;
    heartbeat = window.setInterval(() => {
      fetch(`/api/lease/${leaseId}/heartbeat`, { method: "POST" }).catch(() => {});
    }, 60_000);
  }

  function stopHeartbeat() {
    window.clearInterval(heartbeat);
    heartbeat = null;
  }

  async function releaseLease() {
    stopHeartbeat();
    if (!leaseId) return;
    const id = leaseId;
    leaseId = null;
    try {
      const ok = navigator.sendBeacon?.(`/api/lease/${id}/release`, new Blob([], { type: "text/plain" }));
      if (!ok) {
        await fetch(`/api/lease/${id}`, { method: "DELETE", keepalive: true });
      }
    } catch {
      /* ignore */
    }
  }

  function setupRemoteMedia(s) {
    const sdh = s.sessionDescriptionHandler;
    const pc = sdh?.peerConnection;
    if (!pc) return;
    const remoteStream = new MediaStream();
    pc.getReceivers().forEach((r) => {
      if (r.track) remoteStream.addTrack(r.track);
    });
    pc.addEventListener("track", (ev) => {
      ev.streams[0]?.getTracks().forEach((t) => remoteStream.addTrack(t));
      ui.remoteAudio.srcObject = remoteStream;
      viz.connect(remoteStream);
    });
    if (remoteStream.getTracks().length) {
      ui.remoteAudio.srcObject = remoteStream;
      viz.connect(remoteStream);
    }
  }

  function bindSession(s) {
    session = s;
    s.stateChange.addListener((state) => {
      switch (state) {
        case SessionState.Establishing:
          setStatus("ringing", `Gọi ${dial}…`);
          break;
        case SessionState.Established:
          setStatus("talking");
          startTimer();
          setupRemoteMedia(s);
          break;
        case SessionState.Terminated:
          setStatus("ended");
          stopTimer();
          viz.stop();
          ui.remoteAudio.srcObject = null;
          session = null;
          break;
        default:
          break;
      }
    });
  }

  function sendDtmf(tone) {
    if (!session || session.state !== SessionState.Established) return false;
    const sdh = session.sessionDescriptionHandler;
    // RFC 4733 via RTCRtpSender.dtmf.insertDTMF
    const ok = sdh?.sendDtmf?.(String(tone), { duration: 160, interToneGap: 50 });
    ui.statusMeta.textContent = ok
      ? `Đã gửi DTMF ${tone} (RFC 4733)`
      : `Không gửi được DTMF ${tone}`;
    return !!ok;
  }

  async function connect() {
    clearError(ui.errorBox);
    showDemoFallback(false);

    if (!isSecureContextOk()) {
      setStatus("error");
      renderError(ui.errorBox, ErrorCode.NO_HTTPS);
      showDemoFallback(true);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      renderError(ui.errorBox, ErrorCode.MIC_DENIED, "Trình duyệt không hỗ trợ getUserMedia.");
      showDemoFallback(true);
      return;
    }

    setStatus("connecting", "Xin quyền micro + mở WSS…");
    try {
      const micPromise = navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const timed = Promise.race([
        micPromise,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Hết thời gian chờ quyền micro (15s).")), 15_000),
        ),
      ]);
      const stream = await timed;
      stream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      setStatus("error");
      renderError(ui.errorBox, ErrorCode.MIC_DENIED, String(err.message || err));
      showDemoFallback(true);
      return;
    }

    try {
      await loadConfig();
      account = await acquireAccount();
      ui.acctLabel.textContent = account.softphone_user || account.user;

      const uri = UserAgent.makeURI(`sip:${account.user}@${config.sipDomain}`);
      if (!uri) throw new Error("URI không hợp lệ");

      await disconnect(false);

      ua = new UserAgent({
        uri,
        transportOptions: {
          server: config.wssUrl,
          connectionTimeout: 10,
        },
        authorizationUsername: account.user,
        authorizationPassword: account.password,
        sessionDescriptionHandlerFactoryOptions: {
          constraints: { audio: true, video: false },
          peerConnectionConfiguration: {
            iceServers: config.iceServers || [],
          },
        },
        logLevel: "warn",
        delegate: {
          onDisconnect: (error) => {
            if (error) {
              setStatus("error");
              renderError(ui.errorBox, ErrorCode.WSS_FAIL, String(error.message || error));
              showDemoFallback(true);
            }
          },
        },
      });

      await ua.start();
      registerer = new Registerer(ua);
      registerer.stateChange.addListener((st) => {
        if (st === RegistererState.Registered) {
          setStatus("registered");
          clearError(ui.errorBox);
        }
        if (st === RegistererState.Unregistered && status !== "connecting") {
          /* keep */
        }
      });
      await registerer.register();
      setStatus("registered");
    } catch (err) {
      console.error(err);
      setStatus("error");
      const msg = String(err.message || err);
      let code = ErrorCode.GENERIC;
      if (err.code === ErrorCode.NO_ACCOUNT) code = ErrorCode.NO_ACCOUNT;
      else if (/WebSocket|WSS|timeout|ECONN|failed to connect/i.test(msg)) code = ErrorCode.WSS_FAIL;
      else if (/register|403|401/i.test(msg)) code = ErrorCode.REGISTER_FAIL;
      else if (/fetch|network|offline/i.test(msg)) code = ErrorCode.ASTERISK_OFFLINE;
      renderError(ui.errorBox, code, msg);
      showDemoFallback(true);
    }
  }

  async function call() {
    if (!ua || status === "talking" || status === "ringing") return;
    if (!dial) setDial("0");
    clearError(ui.errorBox);
    const target = UserAgent.makeURI(`sip:${dial}@${config.sipDomain}`);
    if (!target) return;
    const inviter = new Inviter(ua, target, {
      sessionDescriptionHandlerOptions: {
        constraints: { audio: true, video: false },
      },
    });
    bindSession(inviter);
    setStatus("ringing", `Gọi ${dial}…`);
    try {
      await inviter.invite();
    } catch (err) {
      setStatus("registered");
      renderError(ui.errorBox, ErrorCode.ASTERISK_OFFLINE, String(err.message || err));
    }
  }

  async function hangup() {
    if (!session) return;
    try {
      if (session.state === SessionState.Established) {
        await session.bye();
      } else if (session.state === SessionState.Establishing) {
        await session.cancel();
      } else {
        session.dispose?.();
      }
    } catch {
      try {
        session.dispose?.();
      } catch {
        /* ignore */
      }
    }
  }

  async function disconnect(release = true) {
    stopTimer();
    viz.stop();
    try {
      if (session) await hangup();
    } catch {
      /* ignore */
    }
    try {
      await registerer?.unregister();
    } catch {
      /* ignore */
    }
    try {
      await ua?.stop();
    } catch {
      /* ignore */
    }
    ua = null;
    registerer = null;
    session = null;
    if (release) await releaseLease();
  }

  function bindUi() {
    ui.pad.querySelectorAll("[data-digit]").forEach((btn) => {
      btn.addEventListener("click", () => appendDigit(btn.getAttribute("data-digit")));
    });
    ui.root.querySelectorAll("[data-quick]").forEach((btn) => {
      btn.addEventListener("click", () => setDial(btn.getAttribute("data-quick")));
    });
    ui.btnConnect.addEventListener("click", () => connect());
    ui.btnCall.addEventListener("click", () => call());
    ui.btnHangup.addEventListener("click", () => hangup());
    window.addEventListener("pagehide", () => {
      releaseLease();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        /* keep lease; heartbeat handles TTL */
      }
    });
  }

  bindUi();
  setStatus("idle");
  updateDial();

  return {
    connect,
    call,
    hangup,
    setDial,
    sendDtmf,
    disconnect,
  };
}
