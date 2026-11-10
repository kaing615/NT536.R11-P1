import { initNotebook } from "./modules/notebook.js";
import { mountSipDiagram } from "./modules/sip-diagram.js";
import { createSoftphone } from "./modules/softphone.js";

function initNav() {
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

function initTrailerMuteGuard() {
  const video = document.getElementById("trailer-video");
  if (!video) return;
  // Không autoplay có tiếng: đảm bảo muted=false chỉ khi user bấm play
  video.autoplay = false;
  video.removeAttribute("autoplay");
}

async function loadStats() {
  const panel = document.getElementById("stats-panel");
  if (!panel) return;
  try {
    const res = await fetch("/api/stats");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.available) {
      panel.innerHTML = `<p>${data.message || "Chưa có dữ liệu thống kê."}</p>`;
      return;
    }
    const e = data.endings || {};
    panel.innerHTML = `
      <div class="stats-grid">
        <div class="stat"><span>Lượt chơi (RESET)</span><b>${data.plays ?? 0}</b></div>
        <div class="stat"><span>Kết 1 — thoát</span><b>${e.END_WIN ?? 0}</b></div>
        <div class="stat"><span>Kết 2 — báo động</span><b>${e.END_ALARM ?? 0}</b></div>
        <div class="stat"><span>Kết 3 — 113</span><b>${e.END_POLICE ?? 0}</b></div>
        <div class="stat"><span>Dòng log</span><b>${data.lines ?? 0}</b></div>
      </div>`;
  } catch {
    panel.innerHTML =
      "<p>Lease/stats server chưa chạy — bỏ qua mục này hoặc mở <code>npm run lease</code>.</p>";
  }
}

function main() {
  initNav();
  initTrailerMuteGuard();
  mountSipDiagram(document.getElementById("sip-diagram"));

  initNotebook({
    a: document.getElementById("clue-a"),
    b: document.getElementById("clue-b"),
    c: document.getElementById("clue-c"),
    clearBtn: document.getElementById("clue-clear"),
    hint: document.getElementById("notebook-hint"),
  });

  createSoftphone({
    root: document.getElementById("goi"),
    pad: document.querySelector(".pad-grid"),
    dialValue: document.getElementById("dial-value"),
    statusIcon: document.getElementById("status-icon"),
    statusLabel: document.getElementById("status-label"),
    statusMeta: document.getElementById("status-meta"),
    acctLabel: document.getElementById("acct-label"),
    callTimer: document.getElementById("call-timer"),
    canvas: document.getElementById("viz"),
    errorBox: document.getElementById("error-box"),
    demoFallback: document.getElementById("demo-fallback"),
    remoteAudio: document.getElementById("remote-audio"),
    btnConnect: document.getElementById("btn-connect"),
    btnCall: document.getElementById("btn-call"),
    btnHangup: document.getElementById("btn-hangup"),
    pbxLamp: document.getElementById("pbx-lamp"),
  });

  loadStats();
}

main();
