import ui from "@/data/ui-strings.json";
import { mockDoorCheck } from "./mock-server";

export interface DoorKeypadHandlers {
  onWin: () => void;
  onAlarm: () => void;
  onClose: () => void;
  announce: (msg: string) => void;
  playLocal: (src: string) => void;
  /** Lượt còn lại (3→0), lưu vào save bên ngoài */
  getTries: () => number;
  setTries: (n: number) => void;
}

/** Bàn phím cửa 3 ô + 3 đèn lượt; hiển thị dấu chấm (client biết DTMF gửi, không biết đúng/sai). */
export function mountDoorKeypad(root: HTMLElement, h: DoorKeypadHandlers): () => void {
  const wrap = document.createElement("div");
  wrap.className = "puzzle-shell door-keypad";
  wrap.innerHTML = `
    <header class="puzzle-head">
      <h2>${ui.door.title}</h2>
      <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
    </header>
    <p class="puzzle-help">${ui.door.mockNote}</p>
    <div class="door-lights" aria-label="${ui.door.tries}">
      <span class="door-light is-green" data-light="0"></span>
      <span class="door-light is-yellow" data-light="1"></span>
      <span class="door-light is-red" data-light="2"></span>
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
  const dots = wrap.querySelector("[data-dots]")!;

  const refreshDots = () => {
    const shown = buffer
      .split("")
      .map((d) => d) // client biết mình nhấn gì để gửi DTMF
      .join(" ");
    const pads = Array.from({ length: 3 - buffer.length }, () => "•").join(" ");
    dots.textContent = [shown, pads].filter(Boolean).join(" ").trim() || "• • •";
  };

  const refreshLights = () => {
    const left = h.getTries();
    // 3 đèn: xanh = còn 3, vàng = còn 2, đỏ = còn 1
    wrap.querySelectorAll<HTMLElement>(".door-light").forEach((el, i) => {
      el.classList.toggle("is-on", left > 2 - i);
      el.classList.toggle("is-off", left <= 2 - i);
    });
  };
  refreshLights();
  h.playLocal("/assets/audio/door_prompt.wav");

  const press = (digit: string) => {
    if (buffer.length >= 3) return;
    buffer += digit;
    refreshDots();
  };

  wrap.querySelectorAll<HTMLButtonElement>("[data-key]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const k = btn.dataset.key!;
      if (k === "clear") {
        buffer = "";
        refreshDots();
        return;
      }
      if (k === "ok") {
        if (buffer.length !== 3) {
          h.announce("Cần đủ 3 chữ số");
          return;
        }
        const before = h.getTries();
        const result = await mockDoorCheck(buffer, before);
        buffer = "";
        refreshDots();
        if (result.ok) {
          h.playLocal("/assets/audio/ending1_escape.wav");
          h.announce("Mật mã đúng (mock)");
          h.onWin();
          return;
        }
        h.setTries(result.triesLeft);
        refreshLights();
        if (result.ending === "alarm") {
          h.playLocal("/assets/audio/ending2_alarm.wav");
          h.onAlarm();
          return;
        }
        const clip =
          result.triesLeft === 2
            ? "/assets/audio/door_wrong_2left.wav"
            : result.triesLeft === 1
              ? "/assets/audio/door_wrong_1left.wav"
              : "/assets/audio/door_wrong.wav";
        h.playLocal(clip);
        h.announce(`Sai — còn ${result.triesLeft} lần (mock)`);
        return;
      }
      press(k);
    });
  });

  wrap.querySelector("[data-close]")?.addEventListener("click", () => h.onClose());
  return () => wrap.remove();
}
