import type { SaveData } from "@/engine/types";
import { getRoomPropState } from "./room-props";

function dustMotes(
  specs: Array<{ cx: number; cy: number; r: number; dur: number; delay: number; dx: number; dy: number; tone?: "warm" | "cool" }>,
): string {
  return specs
    .map(
      (m) =>
        `<circle class="fx-dust ${m.tone === "cool" ? "fx-dust-cool" : "fx-dust-warm"}" cx="${m.cx}" cy="${m.cy}" r="${m.r}" style="--dur:${m.dur}s;--delay:${m.delay}s;--dx:${m.dx}px;--dy:${m.dy}px"/>`,
    )
    .join("");
}

function starGlint(cx: number, cy: number, cls = ""): string {
  return `<g class="fx-glint ${cls}" transform="translate(${cx} ${cy})">
    <path d="M0-11L2.6-2.6L11 0L2.6 2.6L0 11L-2.6 2.6L-11 0L-2.6-2.6Z"/>
  </g>`;
}

function phoneBeacon(x: number, y: number, s: number): string {
  const lcdX = x + 117 * s;
  const lcdY = y + 36 * s;
  const lcdW = 100 * s;
  const lcdH = 20 * s;
  const ledX = x + 216 * s;
  const ledY = y + 38 * s;
  const ringCx = x + 62 * s;
  const ringCy = y + 66 * s;
  return `<g class="fx-phone-status">
    <rect class="fx-phone-lcd" x="${lcdX.toFixed(1)}" y="${lcdY.toFixed(1)}" width="${lcdW.toFixed(1)}" height="${lcdH.toFixed(1)}" rx="2"/>
    <circle class="fx-phone-led" cx="${ledX.toFixed(1)}" cy="${ledY.toFixed(1)}" r="${(3.6 * s).toFixed(1)}"/>
    <g class="fx-phone-ring">
      <circle class="fx-ring-wave fx-ring-1" cx="${ringCx.toFixed(1)}" cy="${ringCy.toFixed(1)}" r="${(26 * s).toFixed(1)}"/>
      <circle class="fx-ring-wave fx-ring-2" cx="${ringCx.toFixed(1)}" cy="${ringCy.toFixed(1)}" r="${(26 * s).toFixed(1)}"/>
      <circle class="fx-ring-wave fx-ring-3" cx="${ringCx.toFixed(1)}" cy="${ringCy.toFixed(1)}" r="${(26 * s).toFixed(1)}"/>
    </g>
  </g>`;
}

function officeMarkup(includeInteractive: boolean): string {
  const motes = dustMotes([
    { cx: 880, cy: 560, r: 2.1, dur: 9.5, delay: -2.1, dx: 18, dy: -26 },
    { cx: 960, cy: 610, r: 1.6, dur: 11.2, delay: -5.4, dx: -14, dy: -32 },
    { cx: 1050, cy: 540, r: 2.4, dur: 8.8, delay: -1.3, dx: 22, dy: -22 },
    { cx: 1120, cy: 645, r: 1.5, dur: 12.6, delay: -7.2, dx: -18, dy: -28 },
    { cx: 1190, cy: 590, r: 2.0, dur: 10.4, delay: -3.7, dx: 14, dy: -24 },
    { cx: 790, cy: 660, r: 1.7, dur: 13.0, delay: -6.0, dx: 16, dy: -20 },
    { cx: 1265, cy: 650, r: 1.8, dur: 9.8, delay: -4.2, dx: -12, dy: -29 },
    { cx: 430, cy: 310, r: 1.8, dur: 14.2, delay: -3.1, dx: 24, dy: -16, tone: "cool" },
    { cx: 550, cy: 420, r: 1.5, dur: 12.1, delay: -8.4, dx: 20, dy: -20, tone: "cool" },
    { cx: 660, cy: 360, r: 2.0, dur: 15.0, delay: -1.9, dx: 16, dy: -18, tone: "cool" },
    { cx: 730, cy: 500, r: 1.6, dur: 11.4, delay: -4.8, dx: 12, dy: -22, tone: "cool" },
  ]);

  const interactive = includeInteractive
    ? `<g class="fx-picked fx-picked-a">
        <path d="M604 714L736 709L744 755L600 760Z" fill="#8b7356"/>
      </g>
      <g class="fx-picked fx-picked-b">
        <rect x="1146" y="602" width="38" height="13" fill="#34464b"/>
        <rect x="1146" y="615" width="38" height="53" fill="#8b7356"/>
      </g>
      <g class="fx-picked fx-picked-c">
        <polygon points="1420,570 1430,570 1430,645 1420,645" fill="#304146"/>
        <polygon points="1430,570 1466,570 1466,645 1430,645" fill="#25363c"/>
      </g>
      ${starGlint(668, 735, "fx-glint-a")}
      ${starGlint(1165, 628, "fx-glint-b")}
      ${starGlint(1442, 602, "fx-glint-c")}
      <path class="fx-blotter-ready" d="M816 756L1026 747L1042 805L801 817Z"/>
      <g class="fx-door-guard">
        <rect class="fx-door-seam fx-seam-guard" x="155" y="192" width="4" height="460"/>
        <circle class="fx-door-led fx-led-guard" cx="145" cy="368" r="4.5"/>
      </g>
      <g class="fx-door-main">
        <rect class="fx-exit-halo" x="1165" y="106" width="124" height="29" rx="3"/>
        <rect class="fx-door-seam fx-seam-main" x="1096" y="154" width="4" height="432"/>
        <circle class="fx-door-led fx-led-main" cx="1342" cy="348" r="5"/>
      </g>
      <path class="fx-chair-wobble" d="M765 550C729 449 893 431 912 548L932 673H760Z"/>
      <g class="fx-mug-steam">
        <path class="fx-steam-line fx-steam-1" d="M1156 648Q1148 632 1158 614T1154 584"/>
        <path class="fx-steam-line fx-steam-2" d="M1170 646Q1178 628 1168 610T1172 578"/>
      </g>
      ${phoneBeacon(270, 550, 0.87)}`
    : phoneBeacon(270, 550, 0.87);

  return `
    ${includeInteractive ? '<rect class="fx-room-dim" x="0" y="0" width="1600" height="900"/>' : ""}
    ${includeInteractive ? '<rect class="fx-blinds-open" x="305" y="100" width="510" height="175"/>' : ""}
    <g class="fx-parallax">
      <path class="fx-lamp-cone" d="M940 465L1072 453L1375 697L605 727Z"/>
      <ellipse class="fx-lamp-bulb" cx="1038" cy="482" rx="52" ry="12"/>
      <path class="fx-window-shaft" d="M304 451L815 451L1242 685L316 721Z"/>
    </g>
    <g class="fx-skyline-live">
      <circle class="fx-beacon fx-flash" cx="468" cy="242" r="2.6"/>
      <circle class="fx-beacon fx-beacon-2 fx-flash" cx="694" cy="212" r="2.2"/>
      <rect class="fx-distant-win" x="394" y="295" width="4" height="8"/>
      <rect class="fx-distant-win fx-distant-win-2" x="582" y="271" width="4" height="8"/>
    </g>
    ${interactive}
    <g class="fx-dust-field">${motes}</g>
  `;
}

function guardMarkup(): string {
  const monitors = Array.from({ length: 6 }, (_, i) => {
    const x = 650 + (i % 3) * 209;
    const y = 108 + Math.floor(i / 3) * 177;
    const w = 188;
    const h = 145;
    const dur = (2.6 + (i % 4) * 0.45).toFixed(2);
    const delay = (-i * 0.7).toFixed(2);
    return `
      <clipPath id="clip-cam-${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
      <g clip-path="url(#clip-cam-${i})">
        <rect class="fx-cctv-tint" x="${x}" y="${y}" width="${w}" height="${h}"/>
        <rect class="fx-scanline" x="${x}" y="${y - 26}" width="${w}" height="24" style="--dur:${dur}s;--delay:${delay}s"/>
        <rect class="fx-scanline-fine" x="${x}" y="${y}" width="${w}" height="${h}"/>
      </g>
      <circle class="fx-rec-dot" cx="${x + w - 16}" cy="${y + 16}" r="3.4" style="--delay:${delay}s"/>
      <rect class="fx-cam-power" x="${x + w - 24}" y="${y + h + 6}" width="8" height="3"/>
      <rect class="fx-cam-active fx-cam-active-${i}" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="2"/>
    `;
  }).join("");

  const motes = dustMotes([
    { cx: 740, cy: 520, r: 1.7, dur: 11, delay: -2, dx: 16, dy: -24, tone: "cool" },
    { cx: 880, cy: 560, r: 2.0, dur: 9.5, delay: -4.5, dx: -14, dy: -26, tone: "cool" },
    { cx: 1020, cy: 510, r: 1.5, dur: 13, delay: -1.5, dx: 18, dy: -22, tone: "cool" },
    { cx: 1140, cy: 590, r: 1.8, dur: 10.5, delay: -6, dx: -12, dy: -28, tone: "cool" },
  ]);

  return `
    <g class="fx-parallax">
      <path class="fx-cctv-wash" d="M650 480H1255L1340 707L494 744Z"/>
    </g>
    ${monitors}
    <g class="fx-locker-glow">
      <rect class="fx-locker-seam" x="1383" y="509" width="153" height="168"/>
    </g>
    <g class="fx-door-archive">
      <rect class="fx-door-seam fx-seam-archive" x="528" y="149" width="4" height="390"/>
      <circle class="fx-door-led fx-led-archive" cx="516" cy="306" r="4.5"/>
    </g>
    ${phoneBeacon(155, 552, 0.91)}
    <g class="fx-dust-field">${motes}</g>
  `;
}

function archiveMarkup(): string {
  const motes = dustMotes([
    { cx: 720, cy: 480, r: 1.6, dur: 11.4, delay: -2.2, dx: 14, dy: -24, tone: "cool" },
    { cx: 830, cy: 430, r: 2.0, dur: 9.8, delay: -5.1, dx: -16, dy: -28, tone: "cool" },
    { cx: 940, cy: 510, r: 1.5, dur: 12.8, delay: -1.4, dx: 12, dy: -22, tone: "cool" },
    { cx: 560, cy: 540, r: 1.8, dur: 10.7, delay: -6.4, dx: 18, dy: -19 },
    { cx: 1060, cy: 460, r: 1.7, dur: 13.5, delay: -3.8, dx: -14, dy: -25 },
  ]);
  return `
    <clipPath id="clip-archive-crt"><rect x="737" y="367" width="246" height="159"/></clipPath>
    <g class="fx-parallax">
      <ellipse class="fx-crt-halo" cx="860" cy="448" rx="190" ry="120"/>
    </g>
    <g clip-path="url(#clip-archive-crt)">
      <rect class="fx-crt-tint" x="737" y="367" width="246" height="159"/>
      <rect class="fx-scanline" x="737" y="340" width="246" height="22" style="--dur:3.2s;--delay:0s"/>
      <rect class="fx-crt-cursor" x="756" y="492" width="12" height="16"/>
    </g>
    <g class="fx-door-tech">
      <rect class="fx-door-seam fx-seam-tech" x="1255" y="236" width="4" height="368"/>
      <circle class="fx-door-led fx-led-tech" cx="1272" cy="390" r="4.5"/>
    </g>
    ${phoneBeacon(175, 580, 0.87)}
    <g class="fx-dust-field">${motes}</g>
  `;
}

function hackerMarkup(): string {
  const rackLeds = Array.from({ length: 8 }, (_, i) =>
    [0, 1, 2]
      .map((j) => {
        const cls = `fx-rack-led fx-led-${(i * 3 + j) % 6}`;
        return `<rect class="${cls}" x="${758 + j * 13}" y="${91 + i * 39}" width="5" height="4"/>`;
      })
      .join(""),
  ).join("");

  const cabLeds = Array.from({ length: 4 }, (_, i) => {
    const cls = `fx-rack-led fx-led-${(i + 2) % 6}`;
    return `<circle class="${cls}" cx="1325" cy="${225 + i * 59}" r="3.5"/>`;
  }).join("");

  const motes = dustMotes([
    { cx: 810, cy: 250, r: 1.7, dur: 10.2, delay: -1.8, dx: 12, dy: -26, tone: "cool" },
    { cx: 900, cy: 360, r: 2.0, dur: 11.8, delay: -4.9, dx: -16, dy: -24, tone: "cool" },
    { cx: 640, cy: 510, r: 1.6, dur: 12.5, delay: -6.1, dx: 18, dy: -20 },
    { cx: 1150, cy: 480, r: 1.8, dur: 9.6, delay: -2.7, dx: -12, dy: -28, tone: "cool" },
  ]);

  return `
    <g class="fx-parallax">
      <rect class="fx-rack-aura" x="724" y="57" width="200" height="357" rx="4"/>
    </g>
    ${rackLeds}
    ${cabLeds}
    <path class="fx-cable-flow fx-cable-flow-a" d="M864 96C936 153 772 146 864 213S785 290 868 364"/>
    <path class="fx-cable-flow fx-cable-flow-b" d="M838 96C790 176 914 195 829 273S859 335 836 368"/>
    ${starGlint(972, 165, "fx-glint-note")}
    <rect class="fx-aux-sweep" x="1124" y="180" width="245" height="284" rx="3"/>
    <path class="fx-exit-chevron" d="M935 765H991l-14-13m14 13-14 13"/>
    ${phoneBeacon(180, 634, 0.87)}
    <g class="fx-dust-field">${motes}</g>
  `;
}

function doorMarkup(): string {
  const motes = dustMotes([
    { cx: 590, cy: 310, r: 1.8, dur: 10.6, delay: -2.4, dx: 14, dy: -24 },
    { cx: 680, cy: 420, r: 2.1, dur: 9.4, delay: -4.8, dx: -12, dy: -28 },
    { cx: 740, cy: 540, r: 1.6, dur: 12.2, delay: -1.1, dx: 16, dy: -22 },
    { cx: 520, cy: 480, r: 1.7, dur: 11.4, delay: -6.2, dx: 12, dy: -26 },
  ]);
  return `
    <g class="fx-parallax">
      <path class="fx-exit-cone" d="M554 100H745L970 693H314Z"/>
      <rect class="fx-exit-beacon" x="546" y="72" width="202" height="30" rx="3"/>
    </g>
    <path class="fx-conduit-flow" d="M924 410H902V93H820"/>
    <rect class="fx-keypad-screen" x="954" y="246" width="188" height="68" rx="2"/>
    <rect class="fx-crt-cursor" x="1084" y="271" width="10" height="16"/>
    <g class="fx-keypad-leds">
      <circle class="fx-kp-led fx-kp-1" cx="972" cy="233" r="4"/>
      <circle class="fx-kp-led fx-kp-2" cx="988" cy="233" r="4"/>
      <circle class="fx-kp-led fx-kp-3" cx="1004" cy="233" r="4"/>
    </g>
    <g class="fx-dust-field">${motes}</g>
  `;
}

function introP2Markup(): string {
  return `
    <rect class="fx-alarm-wash fx-flash" x="0" y="0" width="1600" height="900"/>
    <rect class="fx-alarm-bar fx-flash" x="646" y="61" width="228" height="26" rx="3"/>
    <g class="fx-impact-burst">
      <line x1="780" y1="450" x2="620" y2="320"/>
      <line x1="780" y1="450" x2="940" y2="310"/>
      <line x1="780" y1="450" x2="600" y2="490"/>
      <line x1="780" y1="450" x2="965" y2="480"/>
      <line x1="780" y1="450" x2="650" y2="610"/>
      <line x1="780" y1="450" x2="910" y2="610"/>
    </g>
  `;
}

function introP3Markup(): string {
  return `
    <rect class="fx-phone-lcd fx-phone-lcd-zoom" x="855" y="405" width="220" height="44" rx="4"/>
    <circle class="fx-phone-led" cx="1095" cy="408" r="7"/>
    <g class="fx-phone-ring is-always-on">
      <circle class="fx-ring-wave fx-ring-1" cx="735" cy="465" r="56"/>
      <circle class="fx-ring-wave fx-ring-2" cx="735" cy="465" r="56"/>
      <circle class="fx-ring-wave fx-ring-3" cx="735" cy="465" r="56"/>
    </g>
  `;
}

function endingMarkup(panelId: string): string {
  const motes = dustMotes([
    { cx: 700, cy: 340, r: 2.0, dur: 10, delay: -1.5, dx: 18, dy: -30 },
    { cx: 820, cy: 480, r: 1.8, dur: 11.5, delay: -4.2, dx: -16, dy: -28 },
    { cx: 920, cy: 290, r: 2.2, dur: 9.2, delay: -6.0, dx: 12, dy: -26 },
  ]);
  if (panelId === "end_win") {
    return `<path class="fx-win-shaft fx-parallax" d="M520 110H1030L1320 900H240Z"/>
      <g class="fx-dust-field">${motes}</g>`;
  }
  if (panelId === "end_alarm") {
    return `<rect class="fx-alarm-wash fx-flash" x="0" y="0" width="1600" height="900"/>
      <rect class="fx-alarm-bar fx-flash" x="646" y="61" width="228" height="26" rx="3"/>`;
  }
  return `<path class="fx-police-glow fx-flash" d="M520 110H1030L1320 900H240Z"/>
    <g class="fx-dust-field">${motes}</g>`;
}

function markupForPanel(panelId: string): string {
  switch (panelId) {
    case "title_main":
    case "p1":
      return officeMarkup(false);
    case "office_wide":
      return officeMarkup(true);
    case "p2":
      return introP2Markup();
    case "p3":
      return introP3Markup();
    case "p4":
    case "door_wide":
      return doorMarkup();
    case "guard_wide":
      return guardMarkup();
    case "archive_wide":
      return archiveMarkup();
    case "hacker_wide":
      return hackerMarkup();
    case "end_win":
    case "end_alarm":
    case "end_police":
      return endingMarkup(panelId);
    default:
      return "";
  }
}

export function syncLivingScene(layer: HTMLElement, panelId: string, save: SaveData): void {
  const f = save.flags;
  const props = getRoomPropState();
  const now = Date.now();
  const ringOffice =
    panelId === "office_wide" &&
    Boolean((f.phone_101 && !f.heard101) || (f.phone_102 && !f.heard102) || (f.phone_103 && !f.heard103));
  const ringGuard = panelId === "guard_wide" && Boolean(f.phone_101 && !f.heard101);
  const ringArchive = panelId === "archive_wide" && Boolean(f.phone_102 && !f.heard102);
  const ringHacker = panelId === "hacker_wide" && Boolean(f.phone_103 && !f.heard103);

  layer.classList.toggle("is-scrap-a-picked", Boolean(f.got_scrap_a));
  layer.classList.toggle("is-scrap-b-picked", Boolean(f.got_scrap_b));
  layer.classList.toggle("is-scrap-c-picked", Boolean(f.got_scrap_c));
  layer.classList.toggle("is-scraps-ready", Boolean(f.scraps_ready) && !f.directory_complete);
  layer.classList.toggle("is-dir-done", Boolean(f.directory_complete));
  layer.classList.toggle("is-cctv-done", Boolean(f.cctv_complete));
  layer.classList.toggle("is-term-done", Boolean(f.terminal_complete));
  layer.classList.toggle("is-cables-done", Boolean(f.cables_complete));
  layer.classList.toggle("is-rack-note", Boolean(f.got_rack_note));
  layer.classList.toggle("is-phone-ringing", ringOffice || ringGuard || ringArchive || ringHacker);
  layer.classList.toggle("is-lamp-off", panelId === "office_wide" && props.lampOff);
  layer.classList.toggle("is-blinds-up", panelId === "office_wide" && props.blindsUp);
  layer.classList.toggle("is-mug-warm", panelId === "office_wide" && props.mugWarm);
  layer.classList.toggle("is-chair-wobble", panelId === "office_wide" && now - props.chairWobbleAt < 650);
  layer.classList.toggle("is-rack-sweep", panelId === "hacker_wide" && now - props.rackSweepAt < 1150);
  layer.classList.toggle("is-sign-flicker", panelId === "door_wide" && now - props.signFlickerAt < 650);
  if (panelId === "guard_wide") layer.dataset.camChannel = String(props.cctvChannel);
  else delete layer.dataset.camChannel;
  layer.dataset.doorTries = String(f.door_tries ?? 3);
}

export function renderLivingScene(panelId: string, save: SaveData, mobileTitle = false): HTMLElement {
  const layer = document.createElement("div");
  layer.className = "panel-living";
  layer.dataset.livingPanel = panelId;
  layer.setAttribute("aria-hidden", "true");
  const body = markupForPanel(panelId);
  if (body) {
    const viewBox = panelId === "title_main" && mobileTitle ? "450 0 1000 900" : "0 0 1600 900";
    layer.innerHTML = `<svg viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice" focusable="false">${body}</svg>`;
  }
  syncLivingScene(layer, panelId, save);
  return layer;
}
