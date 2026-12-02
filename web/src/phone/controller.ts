/**
 * Điều phối SIP / offline / bridge / auto ext 0.
 */
import { acquireAccount, type LeaseHandle } from "./accounts";
import { EventBridgeClient } from "./bridge";
import { SipSession } from "./sip-session";
import { CallAudioWave } from "./audio-wave";
import {
  DEFAULT_PHONE_CONFIG,
  EXT_CLIP,
  LOCAL_CLIPS,
  type BridgeEvent,
  type PhoneLcdState,
  type PhoneMode,
} from "./types";
import {
  errAsteriskOffline,
  errMicDenied,
  errNotHttps,
  errPoolExhausted,
  errWssCert,
} from "./errors-vi";
import { mockDoorCheck } from "@/door/mock-server";

export type PhoneUiHooks = {
  setLcd?: (state: PhoneLcdState, message: string, offline: boolean) => void;
  setWaveStream?: (stream: MediaStream | null) => void;
  playFileOnWave?: (url: string) => void;
  playSfx?: (name: "key" | "ring" | "pickup" | "hangup" | "dial") => void;
  onBridgeEnd?: (result: "WIN" | "ALARM" | "POLICE") => void;
  onDoorWrong?: (triesLeft: number) => void;
  onClipStart?: (clip: string) => void;
  announce?: (msg: string) => void;
};

export class PhoneController {
  mode: PhoneMode = "sip";
  private sip = new SipSession();
  private lease: LeaseHandle | null = null;
  private bridge = new EventBridgeClient();
  private wave = new CallAudioWave();
  private hooks = new Set<PhoneUiHooks>();
  private resetDone = false;
  private inDoorCall = false;
  /** Offline door buffer */
  private offlineDoorBuf = "";
  private unsubscribeSip: (() => void) | null = null;
  private unsubscribeBridge: (() => void) | null = null;
  clientId = `web-${Math.random().toString(36).slice(2, 10)}`;

  addHooks(h: PhoneUiHooks): () => void {
    this.hooks.add(h);
    return () => this.hooks.delete(h);
  }

  /** @deprecated dùng addHooks */
  bind(h: PhoneUiHooks) {
    this.hooks.clear();
    this.hooks.add(h);
  }

  private emitHooks(fn: (h: PhoneUiHooks) => void) {
    for (const h of this.hooks) fn(h);
  }

  get playerId(): string {
    return this.lease?.account.callerId || this.lease?.account.id || "";
  }

  async bootstrap(opts: { isNewGame: boolean; alreadyResetFlag: boolean }): Promise<void> {
    this.unsubscribeSip?.();
    this.unsubscribeSip = this.sip.on((p) => {
      // Đã offline thì bỏ qua LCD/stream SIP (tránh đè «Đang nói chuyện» lên badge ngoại tuyến)
      if (this.mode === "offline") return;
      if (p.state) {
        this.emitHooks((h) => h.setLcd?.(p.state!, p.message || "", false));
      }
      if (p.message) this.emitHooks((h) => h.announce?.(p.message!));
      if (p.remoteStream !== undefined) {
        this.emitHooks((hh) => hh.setWaveStream?.(p.remoteStream!));
      }
    });

    if (DEFAULT_PHONE_CONFIG.forceOffline) {
      this.enterOffline(errAsteriskOffline());
      return;
    }
    try {
      this.lease = await acquireAccount(this.clientId, () => this.enterOffline("Phiên kết nối đã hết hạn. Tiếp tục bằng âm thanh ngoại tuyến."));
      await this.sip.start(this.lease.account);
      this.mode = "sip";
      this.bridge.connect(this.lease.account.callerId || this.lease.account.id);
      this.unsubscribeBridge?.();
      this.unsubscribeBridge = this.bridge.on((evt) => this.onBridge(evt));

      if (opts.isNewGame && !opts.alreadyResetFlag) {
        await this.callExt("0");
        this.resetDone = true;
      }
    } catch (e) {
      const msg = String((e as Error)?.message || e);
      if (/pool|rảnh|503/i.test(msg)) {
        this.emitHooks((h) => h.announce?.(errPoolExhausted()));
        this.enterOffline(errPoolExhausted());
        return;
      }
      this.enterOffline(this.offlineReasonFromError(e));
    }
  }

  private offlineReasonFromError(e: unknown): string {
    const msg = String((e as Error)?.message || e);
    if (/insecure/i.test(msg)) return errNotHttps();
    if (/getUserMedia|NotAllowedError|Permission|mic/i.test(msg)) return errMicDenied();
    if (/certificate|CERT|wss|WebSocket|Failed to fetch|network|load/i.test(msg)) {
      const host = this.lease?.account?.wssUrl
        ? (() => {
            try {
              return new URL(this.lease!.account!.wssUrl).hostname;
            } catch {
              return "127.0.0.1";
            }
          })()
        : "127.0.0.1";
      return errWssCert(host);
    }
    return errAsteriskOffline();
  }

  private enterOffline(reason: string) {
    this.mode = "offline";
    void this.sip.stop();
    this.bridge.close();
    void this.lease?.release();
    this.lease = null;
    this.emitHooks((h) => {
      h.setLcd?.("offline", reason, true);
      h.setWaveStream?.(null);
      h.announce?.("Chế độ ngoại tuyến");
    });
  }

  /** Cho phép game ép offline (mất mạng). */
  forceOffline(reason = errAsteriskOffline()) {
    this.enterOffline(reason);
  }

  private onBridge(evt: BridgeEvent) {
    if (evt.t === "CLIP_START") {
      this.emitHooks((h) => h.onClipStart?.(evt.clip));
    } else if (evt.t === "DOOR_WRONG") {
      this.emitHooks((h) => h.onDoorWrong?.(evt.triesLeft));
    } else if (evt.t === "END") {
      this.inDoorCall = false;
      this.emitHooks((h) => h.onBridgeEnd?.(evt.result));
    }
  }

  async callExt(ext: string): Promise<void> {
    // Offline: không phát beep dial đè lên manh mối (file ngắn dễ bị cảm giác “cúp ngang”)
    if (this.mode !== "offline") this.emitHooks((h) => h.playSfx?.("dial"));
    if (this.mode === "offline") {
      await this.callOffline(ext);
      return;
    }
    try {
      this.emitHooks((h) => h.playSfx?.("ring"));
      if (ext === "100") {
        this.inDoorCall = true;
        this.offlineDoorBuf = "";
      }
      await this.sip.call(ext);
      this.emitHooks((h) => h.playSfx?.("pickup"));
    } catch (e) {
      this.enterOffline(this.offlineReasonFromError(e));
      await this.callOffline(ext);
    }
  }

  private async callOffline(ext: string) {
    this.emitHooks((h) => h.setLcd?.("connecting", `Đang tải lời thoại máy ${ext}…`, true));
    let clip = EXT_CLIP[ext] || "invalid_line";
    if (ext === "103") clip = "friend_clue3";
    const url = LOCAL_CLIPS[clip] || LOCAL_CLIPS.invalid_line;
    this.emitHooks((h) => h.onClipStart?.(clip));
    this.emitHooks((h) => h.playFileOnWave?.(url));
    if (ext === "113") {
      window.setTimeout(() => this.emitHooks((h) => h.onBridgeEnd?.("POLICE")), 600);
    }
    if (ext === "100") {
      this.inDoorCall = true;
      this.offlineDoorBuf = "";
      this.emitHooks((h) =>
        h.setLcd?.("talking", "Khóa cửa — nhập 3 số rồi Xác nhận", true),
      );
    }
  }

  sendDoorDigit(d: string) {
    this.emitHooks((h) => h.playSfx?.("key"));
    if (this.mode === "sip" && this.inDoorCall) {
      this.sip.sendDtmf(d);
      return;
    }
    if (this.inDoorCall && this.offlineDoorBuf.length < 3) {
      this.offlineDoorBuf += d;
    }
  }

  async mockDoorSubmit(digits: string, triesLeft: number) {
    const code = digits || this.offlineDoorBuf;
    const r = await mockDoorCheck(code, triesLeft);
    this.offlineDoorBuf = "";
    if (r.ok) this.emitHooks((h) => h.onBridgeEnd?.("WIN"));
    else if (r.ending === "alarm") this.emitHooks((h) => h.onBridgeEnd?.("ALARM"));
    else this.emitHooks((h) => h.onDoorWrong?.(r.triesLeft));
  }

  async hangup() {
    this.emitHooks((h) => h.playSfx?.("hangup"));
    this.inDoorCall = false;
    if (this.mode === "sip") await this.sip.hangup();
    this.emitHooks((h) => h.setWaveStream?.(null));
    this.emitHooks((h) => h.setLcd?.("ended", "Đã cúp máy", this.mode === "offline"));
  }

  async dispose() {
    this.unsubscribeSip?.();
    this.unsubscribeBridge?.();
    this.unsubscribeSip = null;
    this.unsubscribeBridge = null;
    await this.hangup();
    await this.sip.stop();
    this.bridge.close();
    await this.lease?.release();
    this.lease = null;
    this.resetDone = false;
    this.wave.detach();
  }

  getWave(): CallAudioWave {
    return this.wave;
  }

  didResetAstDb(): boolean {
    return this.resetDone;
  }
}
