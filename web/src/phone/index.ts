import ui from "@/data/ui-strings.json";
import type { SaveData } from "@/engine/types";
import { PhoneController } from "./controller";
import type { PhoneLcdState } from "./types";
import phoneDialogue from "@/data/phone-dialogue.json";
import { assetUrl } from "@/engine/assets";

export { PhoneController } from "./controller";
export type { PhoneLcdState, PhoneMode } from "./types";

export type PhonePanelHandlers = {
  save: SaveData;
  controller: PhoneController;
  announce: (msg: string) => void;
  onEmergency113: () => void;
  onClose: () => void;
  /** Gọi xong ext — cập nhật flag heard* phía game nếu muốn */
  onExtHeard?: (ext: string) => void;
};

const DIRECTORY: Array<{ ext: string; label: string; unlock: keyof SaveData["flags"] | string }> = [
  { ext: "101", label: "101 Bảo vệ", unlock: "phone_101" },
  { ext: "102", label: "102 Kho lưu trữ", unlock: "phone_102" },
  { ext: "103", label: "103 M.", unlock: "phone_103" },
];

function lcdLabel(state: PhoneLcdState): string {
  const map: Record<PhoneLcdState, string> = {
    idle: "Sẵn sàng",
    connecting: "Đang kết nối…",
    registering: "Đăng ký…",
    ready: "Sẵn sàng",
    dialing: "Đang gọi…",
    ringing: "Đổ chuông…",
    talking: "Đang nói chuyện",
    ended: "Kết thúc",
    offline: "Ngoại tuyến",
    error: "Lỗi",
  };
  return map[state] || state;
}

/** Giao diện điện thoại bàn diegetic — khớp máy vẽ trên bàn. */
export function mountPhonePanel(root: HTMLElement, h: PhonePanelHandlers): () => void {
  const wrap = document.createElement("div");
  wrap.className = "phone-chassis phone-panel";
  wrap.innerHTML = `
    <p class="phone-heading">ORION / ĐƯỜNG DÂY NỘI BỘ</p>
    <button type="button" class="phone-x" data-close aria-label="${ui.puzzle.close}">×</button>
    <p class="phone-mode-label" data-mode hidden>Ngoại tuyến</p>
    <div class="phone-body">
      <div class="phone-lcd">
        <div class="phone-lcd-status" data-lcd-status>Sẵn sàng</div>
        <div class="phone-lcd-msg" data-lcd-msg aria-live="polite"></div>
        <canvas class="phone-wave" width="220" height="36" aria-hidden="true" hidden></canvas>
        <progress class="phone-progress" data-audio-progress max="1" value="0" aria-label="Tiến trình lời thoại" hidden></progress>
        <div class="phone-lcd-digits" data-digits></div>
      </div>
      <audio data-remote-audio playsinline></audio>
      <button type="button" class="btn phone-retry" data-audio-retry hidden>Nghe lại lời thoại</button>
      <p class="phone-transcript" data-clip-transcript aria-live="polite" hidden></p>
      <div class="phone-quick" data-quick></div>
      <div class="phone-pad" role="group" aria-label="Bàn phím số">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, "*", 0, "#"]
          .map((k) => `<button type="button" class="phone-key" data-digit="${k}">${k}</button>`)
          .join("")}
      </div>
      <div class="phone-actions">
        <button type="button" class="phone-key phone-key-call" data-call>${ui.phone.call}</button>
        <button type="button" class="phone-key phone-key-hang" data-hangup>${ui.phone.hangup}</button>
        <button type="button" class="phone-key phone-key-113" data-113>${ui.phone.emergency}</button>
      </div>
    </div>
  `;
  root.append(wrap);

  const statusEl = wrap.querySelector("[data-lcd-status]")!;
  const msgEl = wrap.querySelector("[data-lcd-msg]")!;
  const digitsEl = wrap.querySelector("[data-digits]")!;
  const modeEl = wrap.querySelector<HTMLElement>("[data-mode]")!;
  const audioEl = wrap.querySelector<HTMLAudioElement>("[data-remote-audio]")!;
  audioEl.volume = h.save.settings.volVoice;
  const transcript = wrap.querySelector<HTMLElement>("[data-clip-transcript]")!;
  const canvas = wrap.querySelector<HTMLCanvasElement>(".phone-wave")!;
  const quick = wrap.querySelector("[data-quick]")!;

  let buffer = "";
  let lastFile = "";
  let hasPlayback = false;
  const retry = wrap.querySelector<HTMLButtonElement>("[data-audio-retry]")!;
  const progress = wrap.querySelector<HTMLProgressElement>("[data-audio-progress]")!;
  const failed = () => {
    msgEl.textContent = "Không phát được lời thoại. Bấm Nghe lại để thử lại.";
    retry.textContent = "Nghe lại lời thoại";
    retry.hidden = false;
    canvas.hidden = true;
  };
  const updatePlaying = () => {
    if (!hasPlayback) return;
    const muted = audioEl.muted || audioEl.volume === 0;
    wrap.classList.toggle("is-talking", !muted && !audioEl.paused);
    wrap.classList.remove("is-ringing");
    msgEl.textContent = muted ? "Giọng đang tắt." : `Đang nghe máy ${buffer}`;
    retry.hidden = !muted;
    retry.textContent = muted ? "Bật giọng và nghe lại" : "Nghe lại lời thoại";
  };
  const playFile = (url: string) => {
    lastFile = url;
    hasPlayback = true;
    wrap.classList.add("is-ringing");
    wrap.classList.remove("is-talking");
    retry.hidden = true;
    progress.hidden = false;
    progress.value = 0;
    msgEl.textContent = "Đang tải lời thoại…";
    h.controller.getWave().playFile(url, audioEl, canvas, failed);
  };
  audioEl.addEventListener("playing", updatePlaying);
  audioEl.addEventListener("volumechange", () => {
    if (!audioEl.paused) updatePlaying();
  });
  audioEl.addEventListener("waiting", () => {
    if (hasPlayback) msgEl.textContent = "Đang tải lời thoại…";
  });
  audioEl.addEventListener("timeupdate", () => {
    if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
      progress.value = audioEl.currentTime / audioEl.duration;
    }
  });
  audioEl.addEventListener("ended", () => {
    if (!hasPlayback) return;
    wrap.classList.remove("is-talking", "is-ringing");
    msgEl.textContent = "Đã nghe xong. Bạn có thể nghe lại lời thoại.";
    retry.textContent = "Nghe lại lời thoại";
    retry.hidden = false;
    canvas.hidden = true;
  });
  audioEl.addEventListener("error", () => { if (hasPlayback) failed(); });
  retry.addEventListener("click", () => {
    if (audioEl.muted || audioEl.volume === 0) {
      audioEl.muted = false;
      audioEl.volume = 0.9;
    }
    if (lastFile) playFile(lastFile);
    else void audioEl.play().catch(failed);
  });

  const playSfx = (name: "key" | "ring" | "pickup" | "hangup" | "dial") => {
    const a = new Audio(assetUrl(`/assets/audio/sfx/${name}.wav`));
    a.volume = h.save.settings.volSfx;
    void a.play().catch(() => undefined);
  };

  const unsub = h.controller.addHooks({
    setLcd: (state, message, offline) => {
      modeEl.hidden = !offline;
      wrap.classList.toggle("is-offline", offline);
      wrap.classList.toggle("is-ringing", state === "dialing" || state === "ringing");
      wrap.classList.toggle("is-talking", state === "talking");
      // Tránh trùng chữ: badge offline + 1 dòng LCD ngắn
      if (offline) {
        statusEl.textContent = "";
        msgEl.textContent = message || "Nghe manh mối qua bản ghi dự phòng.";
      } else {
        statusEl.textContent = lcdLabel(state);
        msgEl.textContent = message;
      }
    },
    setWaveStream: (stream) => {
      if (stream) {
        hasPlayback = true;
        lastFile = "";
        progress.hidden = true;
        h.controller.getWave().attach(stream, audioEl, canvas, failed);
      } else {
        hasPlayback = false;
        lastFile = "";
        retry.hidden = true;
        progress.hidden = true;
        canvas.hidden = true;
        h.controller.getWave().detach();
      }
    },
    playFileOnWave: playFile,
    onClipStart: (clip) => {
      const entry = (phoneDialogue as Record<string, { speaker: string; text: string }>)[clip];
      transcript.hidden = !entry || !h.save.settings.subtitles;
      transcript.textContent = entry ? `${entry.speaker}: ${entry.text}` : "";
      transcript.scrollTop = 0;
    },
    playSfx,
    announce: h.announce,
  });

  for (const row of DIRECTORY) {
    const locked = !h.save.flags[row.unlock as string];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "phone-speed";
    btn.textContent = row.label;
    btn.disabled = locked;
    btn.title = locked ? ui.phone.locked : row.label;
    btn.addEventListener("click", async () => {
      buffer = row.ext;
      digitsEl.textContent = buffer;
      playSfx("key");
      await h.controller.callExt(row.ext);
      h.onExtHeard?.(row.ext);
    });
    quick.append(btn);
  }

  wrap.querySelectorAll<HTMLButtonElement>("[data-digit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSfx("key");
      digitsEl.classList.remove("is-key-pop");
      void (digitsEl as HTMLElement).offsetWidth;
      digitsEl.classList.add("is-key-pop");
      if (buffer.length >= 4) return;
      buffer += btn.dataset.digit!;
      digitsEl.textContent = buffer;
    });
  });

  wrap.querySelector("[data-call]")?.addEventListener("click", async () => {
    if (!buffer) {
      h.announce("Nhập số máy");
      return;
    }
    if (buffer === "101" && !h.save.flags.phone_101) {
      h.announce(ui.phone.locked);
      return;
    }
    if (buffer === "102" && !h.save.flags.phone_102) {
      h.announce(ui.phone.locked);
      return;
    }
    if (buffer === "103" && !h.save.flags.phone_103) {
      h.announce(ui.phone.locked);
      return;
    }
    await h.controller.callExt(buffer);
    h.onExtHeard?.(buffer);
  });

  wrap.querySelector("[data-hangup]")?.addEventListener("click", () => {
    void h.controller.hangup();
    buffer = "";
    digitsEl.textContent = "";
  });

  wrap.querySelector("[data-113]")?.addEventListener("click", async () => {
    buffer = "113";
    digitsEl.textContent = "113";
    await h.controller.callExt("113");
    h.onEmergency113();
  });

  wrap.querySelector("[data-close]")?.addEventListener("click", () => h.onClose());

  if (h.controller.mode === "offline") {
    modeEl.hidden = false;
    wrap.classList.add("is-offline");
    statusEl.textContent = "";
    msgEl.textContent = "Nghe manh mối qua bản ghi dự phòng.";
  }

  return () => {
    unsub();
    h.controller.getWave().detach();
    wrap.remove();
  };
}

/** @deprecated */
export function openPhoneStub(announce: (msg: string) => void): void {
  announce("Dùng nút Điện thoại trên HUD.");
}
