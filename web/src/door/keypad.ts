import ui from "@/data/ui-strings.json";
import { mockDoorCheck } from "./mock-server";
import type { PhoneController } from "@/phone/controller";
import { LOCAL_CLIPS } from "@/phone/clips";
import { sfx } from "@/engine/sfx";

export interface DoorKeypadHandlers {
  onWin: () => void;
  onAlarm: () => void;
  onClose: () => void;
  announce: (msg: string) => void;
  playLocal: (src: string) => void;
  getTries: () => number;
  setTries: (n: number) => void;
  phone?: PhoneController | null;
}

/**
 * Bàn phím cửa.
 * SIP: DTMF từng phím → Asterisk Read(); kết quả qua event-bridge (không lộ mã).
 * Offline: mock SHA-256 (chỉ test).
 */
export function mountDoorKeypad(root: HTMLElement, h: DoorKeypadHandlers): () => void {
  const wrap = document.createElement("div");
  wrap.className = "puzzle-shell door-keypad";
  const useSip = Boolean(h.phone && h.phone.mode === "sip");
  wrap.innerHTML = `
    <header class="puzzle-head">
      <h2>${ui.door.title}</h2>
      <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
    </header>
    <p class="puzzle-help">${
      useSip
        ? "Cuộc gọi ext 100 — mỗi phím gửi DTMF. Asterisk quyết định; client không biết đúng/sai."
        : ui.door.mockNote
    }</p>
    <p class="phone-mode-label" ${useSip ? "hidden" : ""}>Chế độ ngoại tuyến / mock</p>
    <div class="door-lights" aria-label="${ui.door.tries}">
      <span class="door-light is-green"></span>
      <span class="door-light is-yellow"></span>
      <span class="door-light is-red"></span>
    </div>
    <div class="door-dots" aria-live="polite" data-dots>• • •</div>
    <div class="door-pad" role="group" aria-label="Bàn phím số">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9, "clear", 0, "ok"]
        .map((k) => {
          if (k === "clear")
            return `<button type="button" class="btn door-key" data-key="clear">${ui.puzzle.clear}</button>`;
          if (k === "ok")
            return `<button type="button" class="btn btn-primary door-key" data-key="ok">${ui.puzzle.confirm}</button>`;
          return `<button type="button" class="btn door-key" data-key="${k}">${k}</button>`;
        })
        .join("")}
    </div>
  `;
  root.append(wrap);

  let buffer = "";
  const dots = wrap.querySelector<HTMLElement>("[data-dots]")!;

  const pulseDots = () => {
    dots.classList.remove("is-pop");
    void dots.offsetWidth;
    dots.classList.add("is-pop");
  };

  const shakeWrong = () => {
    sfx("wrong");
    wrap.classList.remove("is-shake");
    void wrap.offsetWidth;
    wrap.classList.add("is-shake");
  };

  const refreshDots = () => {
    const shown = buffer.split("").join(" ");
    const pads = Array.from({ length: 3 - buffer.length }, () => "•").join(" ");
    dots.textContent = [shown, pads].filter(Boolean).join(" ").trim() || "• • •";
  };

  const refreshLights = () => {
    const left = h.getTries();
    wrap.querySelectorAll<HTMLElement>(".door-light").forEach((el, i) => {
      el.classList.toggle("is-on", left > 2 - i);
    });
  };
  refreshLights();

  const unsub = h.phone?.addHooks({
    onBridgeEnd: (result) => {
      if (result === "WIN") h.onWin();
      else if (result === "ALARM") h.onAlarm();
      else if (result === "POLICE") {
        /* 113 handled elsewhere */
      }
    },
    onDoorWrong: (triesLeft) => {
      h.setTries(triesLeft);
      refreshLights();
      buffer = "";
      refreshDots();
      shakeWrong();
      h.announce(`Sai — còn ${triesLeft} lần`);
    },
    onClipStart: (clip) => h.announce(`Clip: ${clip}`),
    announce: h.announce,
    playFileOnWave: (url) => h.playLocal(url),
  });

  void (async () => {
    if (h.phone) await h.phone.callExt("100");
    else h.playLocal(LOCAL_CLIPS.door_prompt);
  })();

  wrap.querySelectorAll<HTMLButtonElement>("[data-key]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const k = btn.dataset.key!;
      if (k === "clear") {
        sfx("click");
        buffer = "";
        refreshDots();
        return;
      }
      if (k === "ok") {
        if (buffer.length !== 3) {
          shakeWrong();
          h.announce("Cần đủ 3 chữ số");
          return;
        }
        sfx("click");
        if (useSip) {
          h.announce("Đã gửi DTMF — chờ phản hồi Asterisk…");
          return;
        }
        const before = h.getTries();
        const result = await mockDoorCheck(buffer, before);
        buffer = "";
        refreshDots();
        if (result.ok) {
          sfx("unlock");
          h.onWin();
          return;
        }
        h.setTries(result.triesLeft);
        refreshLights();
        shakeWrong();
        if (result.ending === "alarm") {
          sfx("alarm");
          h.onAlarm();
          return;
        }
        const clip =
          result.triesLeft === 2
            ? LOCAL_CLIPS.door_wrong_2left
            : result.triesLeft === 1
              ? LOCAL_CLIPS.door_wrong_1left
              : LOCAL_CLIPS.door_wrong;
        h.playLocal(clip);
        h.announce(`Sai — còn ${result.triesLeft} lần (mock)`);
        return;
      }
      if (buffer.length >= 3) return;
      sfx("beep");
      buffer += k;
      refreshDots();
      pulseDots();
      h.phone?.sendDoorDigit(k);
    });
  });

  wrap.querySelector("[data-close]")?.addEventListener("click", () => {
    void h.phone?.hangup();
    h.onClose();
  });

  return () => {
    unsub?.();
    wrap.remove();
  };
}
