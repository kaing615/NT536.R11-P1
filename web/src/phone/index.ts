import ui from "@/data/ui-strings.json";
import type { SaveData } from "@/engine/types";

export type PhoneHandlers = {
  save: SaveData;
  announce: (msg: string) => void;
  onEmergency113: () => void;
  onClose: () => void;
  playLocal: (src: string) => void;
};

const EXTS: Array<{
  ext: string;
  label: string;
  unlockFlag?: string;
  audio: (save: SaveData) => string;
}> = [
  {
    ext: "101",
    label: "101 Bảo vệ",
    unlockFlag: "phone_101",
    audio: () => "/assets/audio/guard_clue1.wav",
  },
  {
    ext: "102",
    label: "102 Kho lưu trữ",
    unlockFlag: "phone_102",
    audio: () => "/assets/audio/archive_clue2.wav",
  },
  {
    ext: "103",
    label: "103 M.",
    unlockFlag: "phone_103",
    audio: (save) =>
      save.flags.heard101
        ? "/assets/audio/friend_clue3.wav"
        : "/assets/audio/friend_refuse.wav",
  },
];

/** Panel điện thoại bàn — Giai đoạn B: Nghe thử WAV local; 113 → KẾT 3. */
export function mountPhonePanel(root: HTMLElement, h: PhoneHandlers): () => void {
  const wrap = document.createElement("div");
  wrap.className = "puzzle-shell phone-panel";
  wrap.innerHTML = `
    <header class="puzzle-head">
      <h2>${ui.phone.title}</h2>
      <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
    </header>
    <p class="puzzle-help">${ui.phone.offline}</p>
    <ul class="phone-list"></ul>
    <button type="button" class="btn btn-danger phone-113" data-113>${ui.phone.emergency}</button>
  `;
  root.append(wrap);
  const list = wrap.querySelector(".phone-list")!;

  for (const row of EXTS) {
    const locked = row.unlockFlag ? !h.save.flags[row.unlockFlag] : false;
    const li = document.createElement("li");
    li.className = "phone-row";
    const callBtn = document.createElement("button");
    callBtn.type = "button";
    callBtn.className = "btn btn-primary";
    callBtn.textContent = `${ui.phone.call} ${row.ext}`;
    callBtn.disabled = locked;
    callBtn.title = locked ? ui.phone.locked : row.label;

    const listenBtn = document.createElement("button");
    listenBtn.type = "button";
    listenBtn.className = "btn";
    listenBtn.textContent = ui.phone.listen;
    listenBtn.disabled = locked;

    const label = document.createElement("span");
    label.textContent = locked ? `${row.label} (${ui.phone.locked})` : row.label;

    const play = () => {
      const src = row.audio(h.save);
      h.playLocal(src);
      if (row.ext === "101") h.save.flags.heard101 = true;
      if (row.ext === "102") h.save.flags.heard102 = true;
      if (row.ext === "103" && h.save.flags.heard101) h.save.flags.heard103 = true;
      h.announce(`${ui.phone.listen} ${row.ext}`);
    };

    callBtn.addEventListener("click", play);
    listenBtn.addEventListener("click", play);
    li.append(label, callBtn, listenBtn);
    list.append(li);
  }

  wrap.querySelector("[data-113]")?.addEventListener("click", () => {
    // Không hỏi xác nhận — thẳng KẾT 3
    h.playLocal("/assets/audio/ending3_police.wav");
    h.onEmergency113();
  });

  wrap.querySelector("[data-close]")?.addEventListener("click", () => h.onClose());
  return () => wrap.remove();
}

/** Stub giữ API cũ */
export function openPhoneStub(announce: (msg: string) => void): void {
  announce("Dùng nút Điện thoại trên HUD.");
}
