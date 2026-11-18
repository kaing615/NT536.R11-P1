/**
 * SIP.js 0.21 — đăng ký WSS + gọi ext trong context [escape].
 */
import type { UserAgent, Registerer, Session } from "sip.js";
import type { PhoneLcdState, SipAccount } from "./types";
import {
  errAsteriskOffline,
  errMicDenied,
  errNotHttps,
  errWssCert,
  errCallDropped,
  errGeneric,
} from "./errors-vi";

export type SipListener = (patch: {
  state?: PhoneLcdState;
  message?: string;
  remoteStream?: MediaStream | null;
}) => void;

function isSecureContextOk(): boolean {
  return window.isSecureContext || location.hostname === "localhost" || location.hostname === "127.0.0.1";
}

export class SipSession {
  private library: typeof import("sip.js") | null = null;
  private ua: UserAgent | null = null;
  private registerer: Registerer | null = null;
  private session: Session | null = null;
  private listeners = new Set<SipListener>();
  account: SipAccount | null = null;
  state: PhoneLcdState = "idle";

  on(fn: SipListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(patch: Parameters<SipListener>[0]) {
    if (patch.state) this.state = patch.state;
    for (const fn of this.listeners) fn(patch);
  }

  async start(account: SipAccount): Promise<void> {
    this.account = account;
    if (!isSecureContextOk()) {
      this.emit({ state: "error", message: errNotHttps() });
      throw new Error("insecure");
    }
    this.emit({ state: "connecting", message: "Đang kết nối WSS…" });
    this.library = await import("sip.js");
    const { UserAgent, Registerer, RegistererState } = this.library;

    const uri = UserAgent.makeURI(`sip:${account.webrtcUser}@${account.sipDomain}`);
    if (!uri) throw new Error("URI không hợp lệ");

    const wssHost = (() => {
      try {
        return new URL(account.wssUrl).hostname;
      } catch {
        return account.sipDomain;
      }
    })();

    this.ua = new UserAgent({
      uri,
      transportOptions: {
        server: account.wssUrl,
      },
      authorizationUsername: account.webrtcUser,
      authorizationPassword: account.password,
      displayName: account.displayName,
      sessionDescriptionHandlerFactoryOptions: {
        constraints: { audio: true, video: false },
        peerConnectionConfiguration: {
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        },
      },
      logLevel: "error",
    });

    this.ua.delegate = {
      onInvite: (invitation) => {
        // Game chỉ gọi đi — từ chối invite vào
        void invitation.reject();
      },
    };

    try {
      await this.ua.start();
    } catch (e) {
      this.emit({
        state: "error",
        message: errWssCert(wssHost) + " " + errAsteriskOffline(),
      });
      throw e;
    }

    this.emit({ state: "registering", message: "Đang đăng ký…" });
    this.registerer = new Registerer(this.ua);
    this.registerer.stateChange.addListener((s) => {
      if (s === RegistererState.Registered) {
        this.emit({ state: "ready", message: `Sẵn sàng (${account.id})` });
      } else if (s === RegistererState.Unregistered) {
        this.emit({ state: "error", message: errAsteriskOffline() });
      }
    });

    try {
      await this.registerer.register();
    } catch (e) {
      const msg = String((e as Error)?.message || e);
      if (/getUserMedia|NotAllowedError|Permission/i.test(msg)) {
        this.emit({ state: "error", message: errMicDenied() });
      } else {
        this.emit({ state: "error", message: errWssCert(wssHost) });
      }
      throw e;
    }
  }

  async call(ext: string): Promise<void> {
    if (!this.ua || !this.account) throw new Error("Chưa đăng ký SIP");
    const { UserAgent, Inviter, SessionState } = this.library!;
    if (this.session) await this.hangup();

    const target = UserAgent.makeURI(`sip:${ext}@${this.account.sipDomain}`);
    if (!target) throw new Error("ext không hợp lệ");

    this.emit({ state: "dialing", message: `Gọi ${ext}…` });
    const inviter = new Inviter(this.ua, target, {
      sessionDescriptionHandlerOptions: {
        constraints: { audio: true, video: false },
      },
    });
    this.session = inviter;

    inviter.stateChange.addListener((s) => {
      if (s === SessionState.Establishing) {
        this.emit({ state: "ringing", message: `Đổ chuông ${ext}…` });
      } else if (s === SessionState.Established) {
        this.emit({ state: "talking", message: `Đang nói chuyện — ${ext}` });
        this.attachRemoteAudio(inviter);
      } else if (s === SessionState.Terminated) {
        this.emit({ state: "ended", message: "Kết thúc cuộc gọi", remoteStream: null });
        this.session = null;
      }
    });

    try {
      await inviter.invite();
    } catch (e) {
      const msg = String((e as Error)?.message || e);
      if (/getUserMedia|NotAllowedError|Permission/i.test(msg)) {
        this.emit({ state: "error", message: errMicDenied() });
      } else {
        this.emit({ state: "error", message: errCallDropped() + " " + errGeneric(msg) });
      }
      throw e;
    }
  }

  private attachRemoteAudio(session: Session) {
    try {
      const sdh = session.sessionDescriptionHandler as {
        peerConnection?: RTCPeerConnection;
      } | null;
      const pc = sdh?.peerConnection;
      if (!pc) return;
      const remote = new MediaStream();
      for (const t of pc.getReceivers()) {
        if (t.track) remote.addTrack(t.track);
      }
      this.emit({ remoteStream: remote });
    } catch {
      /* ignore */
    }
  }

  /** DTMF RFC 4733 qua SIP.js */
  sendDtmf(digit: string): void {
    if (!this.session || this.session.state !== this.library?.SessionState.Established) return;
    const sdh = this.session.sessionDescriptionHandler as {
      sendDtmf?: (tone: string, options?: object) => boolean;
    } | null;
    if (sdh?.sendDtmf) {
      sdh.sendDtmf(digit, { duration: 160, interToneGap: 50 });
    }
  }

  async hangup(): Promise<void> {
    const s = this.session;
    this.session = null;
    if (!s || !this.library) return;
    const { SessionState, Inviter } = this.library;
    try {
      switch (s.state) {
        case SessionState.Initial:
        case SessionState.Establishing:
          if (s instanceof Inviter) await s.cancel();
          break;
        case SessionState.Established:
          await s.bye();
          break;
        default:
          break;
      }
    } catch {
      /* ignore */
    }
    this.emit({ state: "ready", message: "Đã cúp máy", remoteStream: null });
  }

  async stop(): Promise<void> {
    await this.hangup();
    try {
      await this.registerer?.unregister();
    } catch {
      /* ignore */
    }
    try {
      await this.ua?.stop();
    } catch {
      /* ignore */
    }
    this.ua = null;
    this.registerer = null;
    this.emit({ state: "idle", message: "Ngắt SIP", remoteStream: null });
  }
}
