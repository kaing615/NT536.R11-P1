/**
 * Minh họa 2D của ORION, vẽ bằng SVG có ánh sáng: màu chuyển sáng tối, bóng đổ mềm, viền mảnh,
 * vật dựng đúng hình dạng thật (điện thoại bàn có tai nghe gác, cửa có thanh đẩy, tủ hồ sơ có ngăn kéo).
 * Tọa độ đồ vật bám theo hotspot trong src/data/scenes.json; đổi vị trí phải kiểm tra lại vùng bấm.
 */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const out = "public/assets/art/flat";
mkdirSync(out, { recursive: true });

const P = { paper: "#e6dfcd", amber: "#f0b865", red: "#b8553f", blue: "#4f7f95", green: "#4f8f6d", ink: "#0a151c", edge: "#050d12" };
let ANIM = true;
const f = (n) => Math.round(n * 10) / 10;
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

const DEFS = `<defs>
<linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c4553"/><stop offset="1" stop-color="#1b303b"/></linearGradient>
<linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#182b36"/><stop offset="1" stop-color="#0b171f"/></linearGradient>
<linearGradient id="gWoodTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a0825f"/><stop offset="1" stop-color="#7f644a"/></linearGradient>
<linearGradient id="gWoodFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5341"/><stop offset="1" stop-color="#46362a"/></linearGradient>
<linearGradient id="gMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6c4c9"/><stop offset="1" stop-color="#7d8f96"/></linearGradient>
<linearGradient id="gMetalD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c717a"/><stop offset="1" stop-color="#394b54"/></linearGradient>
<linearGradient id="gMetalH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d838c"/><stop offset=".5" stop-color="#8ea1a8"/><stop offset="1" stop-color="#5b707a"/></linearGradient>
<linearGradient id="gDoor" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#547079"/><stop offset=".5" stop-color="#4a636d"/><stop offset="1" stop-color="#3a525c"/></linearGradient>
<linearGradient id="gPhone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b8189"/><stop offset="1" stop-color="#3d515a"/></linearGradient>
<linearGradient id="gHandset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d4f57"/><stop offset="1" stop-color="#1d2b32"/></linearGradient>
<linearGradient id="gScreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#235a5e"/><stop offset="1" stop-color="#0e2c32"/></linearGradient>
<linearGradient id="gKb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b7077"/><stop offset="1" stop-color="#3a4c53"/></linearGradient>
<linearGradient id="gCeramic" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bba98b"/><stop offset=".4" stop-color="#e2d4b8"/><stop offset="1" stop-color="#a7957a"/></linearGradient>
<linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fa66b"/><stop offset="1" stop-color="#1b7a4c"/></linearGradient>
<linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a3a52"/><stop offset="1" stop-color="#0a1a28"/></linearGradient>
<linearGradient id="gLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f2e0"/><stop offset="1" stop-color="#a5bfb2"/></linearGradient>
<linearGradient id="gLamp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b865" stop-opacity=".2"/><stop offset="1" stop-color="#f0b865" stop-opacity="0"/></linearGradient>
<linearGradient id="gLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fae8f"/><stop offset="1" stop-color="#3f7357"/></linearGradient>
<filter id="cloudBlur" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>`;

const rr = (x, y, w, h, fill, r = 3, extra = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}" ${extra}/>`;
const ln = (x1, y1, x2, y2, stroke, w = 2, op = 1) => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
const EDGE = 'stroke="#030a0f" stroke-opacity=".45" stroke-width="1.5"';
const solid = (x, y, w, h, fill, r = 3) => `${rr(x, y, w, h, fill, r, EDGE)}${ln(x + r, y + 1.2, x + w - r, y + 1.2, "#fff", 1.4, 0.18)}`;
const shadow = (cx, cy, rx, ry, op = 0.4) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="#02080c" opacity="${op}" filter="url(#blur)"/>`;
const text = (x, y, s, size = 20, fill = P.paper, anchor = "middle", weight = 700) => `<text x="${f(x)}" y="${f(y)}" fill="${fill}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`;

const paper = (x, y, w = 115, h = 62, { rot = 0, fold = false } = {}) => {
  const n = Math.max(2, Math.floor((h - 18) / 10));
  return `<g transform="rotate(${rot} ${f(x + w / 2)} ${f(y + h / 2)})">${rr(x + 3, y + 5, w, h, "#02080c", 2, 'opacity=".4" filter="url(#blur)"')}${rr(x, y, w, h, P.paper, 1.5, 'stroke="#8d8672" stroke-width="1"')}${fold ? `<path d="M${f(x + w - 22)} ${y}V${y + 22}H${f(x + w)}Z" fill="#c4bca6"/>` : ""}${Array.from({ length: n }, (_, i) => ln(x + 10, y + 13 + i * 10, x + w - (i % 2 ? 26 : 12), y + 13 + i * 10, "#6f7068", 1.4, 0.7)).join("")}</g>`;
};

const desk = (x, y, w, h) => {
  const fy = y + h;
  const grain = Array.from({ length: 6 }, (_, k) => ln(x + 24, y + ((k + 1) * h) / 7, x + w - 24, y + ((k + 1) * h) / 7 + (k % 2 ? 4 : -4), "#4a3626", 1.5, 0.16)).join("");
  return `${shadow(x + w / 2, fy + 70, w * 0.5, 30, 0.5)}${rr(x + 30, fy + 26, 50, Math.max(10, 920 - fy - 26), "url(#gWoodFront)", 2, EDGE)}${rr(x + w - 80, fy + 26, 50, Math.max(10, 920 - fy - 26), "url(#gWoodFront)", 2, EDGE)}${rr(x + 80, fy + 26, w - 160, 70, "#0a141a", 0, 'opacity=".55"')}${rr(x, y, w, h, "url(#gWoodTop)", 5, EDGE)}${grain}${rr(x, fy, w, 28, "url(#gWoodFront)", 3, EDGE)}${ln(x + 4, fy + 1.5, x + w - 4, fy + 1.5, "#d6b891", 1.5, 0.3)}`;
};

const coil = (x0, y0, x1, y1, n = 12, r = 8) => {
  const pts = [];
  for (let i = 0; i <= n * 8; i++) {
    const t = i / (n * 8);
    pts.push(`${f(x0 + (x1 - x0) * t + r * Math.cos(t * n * 2 * Math.PI))} ${f(y0 + (y1 - y0) * t + r * Math.sin(t * n * 2 * Math.PI))}`);
  }
  const d = `M${pts.join("L")}`;
  return `<path d="${d}" fill="none" stroke="#18242b" stroke-width="3.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#5d747c" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
};

const phone = (x, y, s = 1) => {
  const keys = Array.from({ length: 12 }, (_, i) => `${rr(80 + (i % 3) * 31, 106 + Math.floor(i / 3) * 14, 25, 10, "#d3dbdb", 3, 'stroke="#243038" stroke-width="1"')}${ln(84 + (i % 3) * 31, 108 + Math.floor(i / 3) * 14, 101 + (i % 3) * 31, 108 + Math.floor(i / 3) * 14, "#fff", 1, 0.6)}`).join("");
  return `<g transform="translate(${x} ${y}) scale(${s})">${shadow(125, 170, 130, 12, 0.55)}${coil(12, 150, -84, 200, 10, 7)}<path d="M8 160 L34 74 Q36 66 46 66 H204 Q214 66 216 74 L242 160 Q244 169 235 169 H15 Q6 169 8 160Z" fill="url(#gPhone)" ${EDGE}/><path d="M34 74 Q36 66 46 66 H204 Q214 66 216 74 L221 92 H29Z" fill="#fff" opacity=".08"/>${rr(54, 54, 22, 16, "#2a3a42", 3)}${rr(174, 54, 22, 16, "#2a3a42", 3)}${rr(8, 20, 60, 36, "url(#gHandset)", 14, EDGE)}${rr(182, 20, 60, 36, "url(#gHandset)", 14, EDGE)}${rr(52, 30, 146, 22, "url(#gHandset)", 11, EDGE)}${ln(22, 25, 56, 25, "#fff", 1.4, 0.2)}${ln(196, 25, 230, 25, "#fff", 1.4, 0.2)}${[0, 1, 2].map((i) => `<circle cx="${22 + i * 10}" cy="40" r="2" fill="#0a1419"/><circle cx="${196 + i * 10}" cy="40" r="2" fill="#0a1419"/>`).join("")}${rr(86, 78, 78, 20, "#b6d0b5", 3, 'stroke="#1c2d26" stroke-width="1.5"')}${ln(92, 88, 126, 88, "#3d5a47", 3, 0.8)}${ln(132, 88, 156, 88, "#3d5a47", 3, 0.5)}${keys}${[0, 1, 2].map((i) => `<circle cx="46" cy="${86 + i * 16}" r="4.5" fill="${i === 0 ? P.amber : "#a4b3b6"}" stroke="#1c2a31" stroke-width="1"/><circle cx="204" cy="${86 + i * 16}" r="4.5" fill="#a4b3b6" stroke="#1c2a31" stroke-width="1"/>`).join("")}</g>`;
};

const keyboard = (x, y, w, h) => {
  const kw = (w - 28) / 12;
  const kh = (h - 20) / 4;
  let keys = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    const kx = x + 14 + c * kw + (r === 1 ? kw * 0.3 : r === 2 ? kw * 0.6 : 0);
    if (kx + kw > x + w - 10) continue;
    keys += `${rr(kx, y + 8 + r * kh, kw - 3, kh - 3, "#c4cece", 2, 'stroke="#27343b" stroke-width="1"')}${ln(kx + 2, y + 9.5 + r * kh, kx + kw - 5, y + 9.5 + r * kh, "#fff", 1, 0.55)}`;
  }
  keys += rr(x + w * 0.24, y + 8 + 3 * kh, w * 0.5, kh - 3, "#c4cece", 2, 'stroke="#27343b" stroke-width="1"');
  return `${shadow(x + w / 2, y + h + 4, w * 0.5, 9, 0.5)}${rr(x, y, w, h, "url(#gKb)", 6, EDGE)}${keys}`;
};

const mug = (x, y) => `${shadow(x + 52, y + 106, 62, 10, 0.5)}<path d="M${x} ${y + 16}V${y + 88}Q${x} ${y + 104} ${x + 16} ${y + 104}H${x + 74}Q${x + 90} ${y + 104} ${x + 90} ${y + 88}V${y + 16}Z" fill="url(#gCeramic)" ${EDGE}/>${rr(x, y + 52, 90, 10, P.red, 0, 'opacity=".85"')}<path d="M${x + 88} ${y + 34}C${x + 124} ${y + 28} ${x + 124} ${y + 82} ${x + 86} ${y + 78}" fill="none" stroke="#a18f73" stroke-width="11" stroke-linecap="round"/><path d="M${x + 88} ${y + 34}C${x + 120} ${y + 30} ${x + 120} ${y + 78} ${x + 86} ${y + 76}" fill="none" stroke="#d9cbb0" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="${x + 45}" cy="${y + 16}" rx="45" ry="11" fill="#e4d7bd" ${EDGE}/><ellipse cx="${x + 45}" cy="${y + 17}" rx="38" ry="8" fill="#38231a"/><ellipse cx="${x + 38}" cy="${y + 15}" rx="14" ry="2.5" fill="#6b4a37" opacity=".7"/>`;

const photoFrame = (x, y, w, h) => `${shadow(x + w / 2, y + h + 6, w * 0.5, 9, 0.45)}<path d="M${x + w / 2 - 14} ${y + 12}L${x + w / 2} ${y - 2}L${x + w / 2 + 14} ${y + 12}Z" fill="#4a3829"/>${rr(x, y, w, h, "#7a5f46", 3, EDGE)}${rr(x + 9, y + 9, w - 18, h - 18, "#e9e2d0", 2)}<clipPath id="cpPhoto"><rect x="${x + 17}" y="${y + 17}" width="${w - 34}" height="${h - 34}"/></clipPath><g clip-path="url(#cpPhoto)">${rr(x + 17, y + 17, w - 34, h - 34, "url(#gNight)", 0)}<path d="M${x + 17} ${y + h - 17}L${x + 17} ${y + h - 52}Q${x + 50} ${y + h - 70} ${x + 80} ${y + h - 46}Q${x + 105} ${y + h - 64} ${x + w - 17} ${y + h - 44}V${y + h - 17}Z" fill="#0f2a3a"/><circle cx="${x + w - 44}" cy="${y + 40}" r="9" fill="#e9dfbf" opacity=".9"/><ellipse cx="${x + 62}" cy="${y + h - 38}" rx="7" ry="9" fill="#050d12"/><ellipse cx="${x + 80}" cy="${y + h - 36}" rx="6" ry="8" fill="#050d12"/></g>`;

const plant = (x, y, { stand = true } = {}) => {
  const leaves = [-62, -34, -10, 14, 38, 62].map((a, i) => `<g transform="translate(${x + 50} ${y + 102}) rotate(${a})"><path d="M0 0C-${10 + (i % 2) * 6} -${34 + (i % 3) * 6} -${6} -${70 + (i % 2) * 14} 0 -${88 + (i % 3) * 10}C${6} -${70 + (i % 2) * 14} ${10 + (i % 2) * 6} -${34 + (i % 3) * 6} 0 0Z" fill="url(#gLeaf)" ${EDGE}/><path d="M0 -4V-${70 + (i % 2) * 14}" stroke="#2f5a44" stroke-width="1.5" opacity=".7"/></g>`).join("");
  const pot = `<path d="M${x} ${y + 100}H${x + 100}L${x + 90} ${y + 168}Q${x + 89} ${y + 176} ${x + 80} ${y + 176}H${x + 20}Q${x + 11} ${y + 176} ${x + 10} ${y + 168}Z" fill="#b2865f" ${EDGE}/>${rr(x - 4, y + 94, 108, 14, "#c79a70", 3, EDGE)}${ln(x + 14, y + 124, x + 18, y + 164, "#fff", 4, 0.1)}${rr(x + 8, y + 176, 84, 12, "#2a3a42", 2)}`;
  if (!stand) return `${shadow(x + 50, y + 190, 66, 6, 0.55)}${leaves}${pot}`;
  return `${shadow(x + 50, y + 330, 62, 10, 0.45)}${leaves}${pot}${ln(x + 24, y + 188, x + 18, y + 330, "#2a3a42", 6)}${ln(x + 76, y + 188, x + 82, y + 330, "#2a3a42", 6)}${rr(x + 8, y + 322, 84, 8, "#233239", 2)}`;
};

const windowObj = (x, y, w, h) => {
  const R = rng(7);
  let city = "";
  for (let bx = x + 6; bx < x + w - 6; ) {
    const bw = 30 + R() * 46;
    const bh = 50 + R() * h * 0.45;
    city += rr(bx, y + h - 16 - bh, bw, bh, "#0b1d2b", 1);
    for (let k = 0; k < 6; k++) if (R() > 0.55) city += rr(bx + 5 + R() * (bw - 14), y + h - 16 - bh + 8 + R() * (bh - 20), 5, 7, P.amber, 0, 'opacity=".75"');
    bx += bw + 3;
  }
  const slope = -0.23;
  const pad = Math.abs(slope) * h;
  const layer = (n, len, op, sw, dur, seed) => {
    const Rr = rng(seed);
    let d = "";
    for (let i = 0; i < n; i++) d += `M${f(x - pad + Rr() * (w + 2 * pad))} ${f(y + Rr() * h)}l${f(slope * len)} ${len}`;
    const streaks = (extra = "") => `<path d="${d}" fill="none" stroke="#a6cde0" stroke-width="${sw}" stroke-linecap="round" opacity="${op}" ${extra}/>`;
    if (!ANIM) return streaks();
    return `<g><animateTransform attributeName="transform" type="translate" from="0 0" to="${f(slope * h)} ${h}" dur="${dur}s" repeatCount="indefinite"/>${streaks()}${streaks(`transform="translate(${f(pad)} ${-h})"`)}</g>`;
  };
  const cloudBlob = (cx, cy, sx, sy, op) => `<g opacity="${op}" filter="url(#cloudBlur)"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(sx)}" ry="${f(sy)}" fill="#3d5568"/><ellipse cx="${f(cx + sx * 0.5)}" cy="${f(cy + sy * 0.25)}" rx="${f(sx * 0.7)}" ry="${f(sy * 0.8)}" fill="#334a5c"/><ellipse cx="${f(cx - sx * 0.55)}" cy="${f(cy + sy * 0.2)}" rx="${f(sx * 0.6)}" ry="${f(sy * 0.75)}" fill="#2b4150"/></g>`;
  const drift = (inner, dist, dur, begin = 0) => ANIM ? `<g><animateTransform attributeName="transform" type="translate" values="${-dist} 0;${dist} 0;${-dist} 0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite"/>${inner}</g>` : `<g>${inner}</g>`;
  const clouds = drift(cloudBlob(x + w * 0.25, y + h * 0.12, w * 0.3, h * 0.1, 0.85) + cloudBlob(x + w * 0.78, y + h * 0.2, w * 0.28, h * 0.09, 0.7), w * 0.1, 52, 8) + drift(cloudBlob(x + w * 0.5, y + h * 0.3, w * 0.34, h * 0.08, 0.55), w * 0.14, 38, 20);
  const flash = ANIM ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dfeaf2" opacity="0"><animate attributeName="opacity" values="0;0;0.55;0.05;0.38;0;0" keyTimes="0;.88;.893;.9;.907;.935;1" dur="17s" repeatCount="indefinite"/></rect>` : "";
  const rain = layer(70, 14, 0.16, 1, 1.4, 11) + layer(46, 26, 0.26, 1.2, 0.9, 12) + layer(24, 44, 0.38, 1.6, 0.58, 13);
  const glassDrops = Array.from({ length: 7 }, () => {
    const cx = x + 30 + R() * (w - 60);
    const cy = y + 20 + R() * h * 0.4;
    const slide = f(70 + R() * 90);
    const dur = f(5 + R() * 5);
    const shape = `<circle cx="${f(cx)}" cy="${f(cy)}" r="2.8" fill="#cfe6f0" opacity=".5"/><circle cx="${f(cx - 0.9)}" cy="${f(cy - 0.9)}" r="1" fill="#fff" opacity=".7"/>`;
    if (!ANIM) return `<g>${shape}</g>`;
    return `<g><animateTransform attributeName="transform" type="translate" from="0 0" to="0 ${slide}" dur="${dur}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.85;1" dur="${dur}s" repeatCount="indefinite"/>${shape}</g>`;
  }).join("");
  return `${shadow(x + w / 2, y + h + 18, w * 0.52, 12, 0.4)}${rr(x - 12, y - 12, w + 24, h + 24, "#0d1b23", 3, EDGE)}<clipPath id="cw"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#cw)">${rr(x, y, w, h, "url(#gNight)", 0)}<circle cx="${f(x + w * 0.8)}" cy="${f(y + h * 0.22)}" r="16" fill="#dfe6df" opacity=".85"/>${clouds}${city}${rain}${glassDrops}${flash}<path d="M${x + w * 0.1} ${y}L${x + w * 0.38} ${y}L${x + w * 0.12} ${y + h}L${x - 10} ${y + h}Z" fill="#fff" opacity=".05"/></g>${ln(x + w / 2, y, x + w / 2, y + h, "#0d1b23", 8)}${ln(x, y + h * 0.55, x + w, y + h * 0.55, "#0d1b23", 8)}${ln(x + w / 2 - 3, y, x + w / 2 - 3, y + h, "#7d949d", 1.5, 0.4)}${rr(x - 20, y + h + 12, w + 40, 12, "url(#gMetal)", 2, EDGE)}`;
};

const exitSign = (cx, y, label = "LỐI RA") => `${rr(cx - 56, y - 6, 112, 48, "#1fa064", 8, 'opacity=".28" filter="url(#blur)"')}${rr(cx - 60, y, 120, 36, "url(#gGreen)", 4, EDGE)}${text(cx, y + 25, label, 17, "#fff")}`;

const door = (x, y, w, h, { plaque = "", sign = "", open = false, glass = true, bar = true } = {}) => {
  const frame = `${shadow(x + w / 2, y + h + 4, w * 0.6, 8, 0.4)}${rr(x - 16, y - 16, w + 32, h + 16, "#0f1d25", 3, EDGE)}${ln(x - 14, y - 14, x + w + 14, y - 14, "#fff", 1.4, 0.15)}`;
  const top = sign ? exitSign(x + w / 2, y - 62, sign) : "";
  if (open) {
    return `${frame}${rr(x, y, w, h, "url(#gLight)", 0)}<path d="M${x} ${y}L${x + w * 0.3} ${y + h * 0.035}V${y + h * 0.965}L${x} ${y + h}Z" fill="url(#gDoor)" ${EDGE}/>${rr(x + w * 0.04, y + h * 0.1, w * 0.18, h * 0.3, "#3b525c", 1)}${top}`;
  }
  const upper = glass
    ? `${rr(x + w * 0.28, y + h * 0.1, w * 0.44, h * 0.2, "#12303b", 3, 'stroke="#8ea3ab" stroke-width="2"')}${ln(x + w * 0.28, y + h * 0.2, x + w * 0.72, y + h * 0.2, "#6c8791", 1, 0.5)}${ln(x + w * 0.5, y + h * 0.1, x + w * 0.5, y + h * 0.3, "#6c8791", 1, 0.5)}<path d="M${x + w * 0.3} ${y + h * 0.28}L${x + w * 0.42} ${y + h * 0.11}H${x + w * 0.5}L${x + w * 0.36} ${y + h * 0.28}Z" fill="#fff" opacity=".07"/>`
    : rr(x + w * 0.14, y + h * 0.08, w * 0.72, h * 0.34, "#3d545e", 2, 'stroke="#6f8791" stroke-opacity=".6" stroke-width="1.5"');
  const lower = rr(x + w * 0.14, y + h * 0.5, w * 0.72, h * 0.42, "#3d545e", 2, 'stroke="#6f8791" stroke-opacity=".6" stroke-width="1.5"');
  const pushbar = bar ? `${rr(x + w * 0.1, y + h * 0.46, w * 0.8, 11, "url(#gMetal)", 5, EDGE)}${rr(x + w * 0.1, y + h * 0.455, 10, 20, "#5c717a", 2)}${rr(x + w * 0.9 - 10, y + h * 0.455, 10, 20, "#5c717a", 2)}` : `${rr(x + w - 40, y + h * 0.5, 12, 36, "url(#gMetal)", 5, EDGE)}`;
  const hinges = [0.12, 0.5, 0.88].map((t) => rr(x - 7, y + h * t - 14, 9, 28, "#6b8089", 2, EDGE)).join("");
  const pl = plaque ? `${rr(x + w / 2 - 38, y + h * 0.36, 76, 22, "url(#gMetal)", 2, EDGE)}${text(x + w / 2, y + h * 0.36 + 16, plaque, 13, "#10232e")}` : "";
  return `${frame}${rr(x, y, w, h, "url(#gDoor)", 2, EDGE)}${upper}${lower}${hinges}${pushbar}${pl}${top}`;
};

const mat = (x, y, w, label = "") => `${shadow(x + w / 2, y + 44, w * 0.5, 7, 0.35)}<path d="M${x + 22} ${y}H${x + w - 22}L${x + w} ${y + 44}H${x}Z" fill="#1c3039" ${EDGE}/>${[0, 1, 2].map((i) => `<path d="M${x + w / 2 - 70 + i * 54} ${y + 12}l22 10l-22 10" fill="none" stroke="${P.amber}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="${0.45 + i * 0.25}"/>`).join("")}${label ? text(x + w / 2, y + 38, label, 11, "#9fb4bb", "middle", 600) : ""}`;

const lampCone = `<path d="M1215 44L1312 44L1500 748L1010 748Z" fill="url(#gLamp)"/>${rr(1208, 34, 110, 16, "#22333b", 3, EDGE)}${rr(1226, 50, 74, 8, P.amber, 3)}`;

const base = (x0 = 0) => {
  const W = 1600 - x0;
  return [
    rr(x0, 0, W, 760, "url(#gWall)", 0),
    ...Array.from({ length: Math.ceil(W / 200) }, (_, i) => ln(x0 + 200 * i + 100, 34, x0 + 200 * i + 100, 610, "#000", 2, 0.14) + ln(x0 + 200 * i + 102, 34, x0 + 200 * i + 102, 610, "#fff", 1, 0.04)),
    rr(x0, 0, W, 34, "#14242c", 0),
    ln(x0, 34, 1600, 34, "#000", 3, 0.4),
    rr(x0, 610, W, 130, "#1a2e38", 0),
    ln(x0, 610, 1600, 610, "#86a0ab", 2, 0.3),
    rr(x0, 738, W, 14, "#0e1c24", 0),
    ln(x0, 738, 1600, 738, "#92aab4", 1.5, 0.25),
    rr(x0, 752, W, 148, "url(#gFloor)", 0),
    ...Array.from({ length: 25 }, (_, i) => ln(800 + (i - 16) * 150, 752, 800 + (i - 16) * 300, 900, "#8fb0bb", 1, 0.09)),
    ...[785, 830, 880].map((y) => ln(x0, y, 1600, y, "#8fb0bb", 1, 0.07)),
    lampCone,
  ].join("");
};

const frame = (body, title, w = 1600, h = 900, x0 = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} 0 ${w} ${h}" role="img" aria-label="${title}"><title>${title}</title>${DEFS}${body}</svg>\n`;
const save = (name, body, title, w, h, x0) => writeFileSync(join(out, `${name}.svg`), frame(body, title, w, h, x0));

const keypad = (x, y) => {
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, "X", 0, "OK"];
  const keys = digits.map((d, i) => {
    const kx = x + 26 + (i % 3) * 74;
    const ky = y + 118 + Math.floor(i / 3) * 66;
    return `${rr(kx, ky, 62, 52, d === "OK" ? "#6ea88a" : "url(#gMetal)", 6, EDGE)}${ln(kx + 6, ky + 2.5, kx + 56, ky + 2.5, "#fff", 1.5, 0.5)}${text(kx + 31, ky + 34, String(d), 22, "#10232e")}`;
  }).join("");
  return `${shadow(x + 132, y + 420, 140, 12, 0.45)}${rr(x, y, 265, 414, "url(#gMetalH)", 10, EDGE)}${rr(x + 8, y + 8, 249, 398, "none", 7, 'stroke="#fff" stroke-opacity=".12" stroke-width="1.5"')}${[[14, 14], [251, 14], [14, 400], [251, 400]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="4" fill="#2c3d45"/><path d="M${x + a - 3} ${y + b}H${x + a + 3}" stroke="#7e939b" stroke-width="1.4"/>`).join("")}${rr(x + 24, y + 26, 217, 62, "#102a22", 4, 'stroke="#05100c" stroke-width="2"')}${text(x + 132, y + 68, "_  _  _", 32, "#8fe0b2")}${keys}`;
};

const rack = (x, y, w, h) => {
  const unitH = (h - 24) / 5;
  const units = Array.from({ length: 5 }, (_, i) => {
    const uy = y + 12 + i * unitH;
    return `${rr(x + 12, uy, w - 24, unitH - 6, "#243842", 2, EDGE)}${Array.from({ length: 8 }, (_, k) => ln(x + 26, uy + 10 + k * 3.4, x + w * 0.55, uy + 10 + k * 3.4, "#0a151a", 1.6, 0.7)).join("")}${[0, 1, 2].map((k) => `<circle cx="${x + w - 40 + k * 10}" cy="${uy + 14}" r="2.6" fill="${k === 0 ? "#6fd39a" : k === 1 ? P.amber : "#415860"}"/>`).join("")}${rr(x + w - 62, uy + unitH - 24, 40, 8, "#0f1d24", 1)}`;
  }).join("");
  return `${shadow(x + w / 2, y + h + 6, w * 0.55, 10, 0.5)}${rr(x, y, w, h, "url(#gMetalD)", 4, EDGE)}${units}`;
};

const monitor = (x, y, w, h, i) => {
  const vx = x + w / 2;
  const vy = y + h * (0.42 + (i % 3) * 0.04);
  const scene = [
    `${ln(x + 14, y + h - 18, vx - 10, vy, "#7fb0b0", 2, 0.6)}${ln(x + w - 14, y + h - 18, vx + 10, vy, "#7fb0b0", 2, 0.6)}${rr(vx - 10, vy - 6, 20, 30, "#1a3a40", 1)}`,
    `${rr(x + 18, y + 26, w - 36, h - 50, "none", 1, 'stroke="#7fb0b0" stroke-width="2" opacity=".5"')}${ln(x + 18, y + h * 0.55, x + w - 18, y + h * 0.55, "#7fb0b0", 2, 0.5)}${rr(x + w * 0.58, y + h * 0.3, 26, 40, "#1a3a40", 1)}`,
    `${ln(x + 12, y + h * 0.7, x + w - 12, y + h * 0.7, "#7fb0b0", 2, 0.6)}${rr(x + 22, y + h * 0.38, 34, 34, "#1a3a40", 1)}${rr(x + w - 66, y + h * 0.3, 40, 42, "#1a3a40", 1)}`,
  ][i % 3];
  return `${shadow(x + w / 2, y + h + 6, w * 0.5, 6, 0.4)}${rr(x, y, w, h, "#16232a", 5, EDGE)}${rr(x + 8, y + 8, w - 16, h - 16, "url(#gScreen)", 3)}${scene}${text(x + 16, y + 26, `CAM 0${i + 1}`, 11, "#a8dccb", "start", 600)}<circle cx="${x + w - 20}" cy="${y + 22}" r="3.5" fill="#d9574b"/>${ln(x + 8, y + h * 0.5, x + w - 8, y + h * 0.5, "#fff", 1, 0.05)}`;
};

// ---------------- Cảnh ----------------
const clock = (cx, cy, r) => `${shadow(cx, cy + r + 8, r, 5, 0.4)}<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="#2a3a42" ${EDGE}/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#e6dfcd"/>${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return ln(cx + (r - 8) * Math.sin(a), cy - (r - 8) * Math.cos(a), cx + (r - 3) * Math.sin(a), cy - (r - 3) * Math.cos(a), "#3a3a34", i % 3 ? 1.5 : 2.6); }).join("")}${ln(cx, cy, cx + 3, cy - r * 0.5, "#1a1a18", 3)}${ln(cx, cy, cx - r * 0.55, cy + 8, "#1a1a18", 2.2)}<circle cx="${cx}" cy="${cy}" r="2.6" fill="#b8553f"/>`;
const noticeBoard = `${shadow(1100, 348, 150, 8, 0.4)}${rr(960, 150, 280, 196, "#7a5f46", 4, EDGE)}${rr(972, 162, 256, 172, "#a8875f", 2)}${paper(988, 176, 70, 52, { rot: -3 })}${paper(1078, 172, 60, 70, { rot: 2 })}${paper(1156, 180, 56, 48, { rot: -2 })}${paper(1006, 250, 80, 60, { rot: 3 })}${paper(1108, 262, 90, 50, { rot: -1.5 })}${[[1023, 180], [1108, 176], [1184, 184], [1046, 254], [1153, 266]].map(([px, py]) => `<circle cx="${px}" cy="${py}" r="4" fill="#b8553f" stroke="#050d12" stroke-opacity=".5"/>`).join("")}`;
const officeBody = () => `${base(-600)}${windowObj(256, 75, 535, 350)}${plant(300, 249, { stand: false })}${door(-225, 112, 275, 626, { sign: "LỐI RA", plaque: "" })}${door(1500, 405, 92, 333, { glass: false, bar: false })}${clock(1100, 92, 34)}${noticeBoard}${desk(150, 560, 1330, 230)}${phone(178, 522)}${keyboard(495, 610, 370, 92)}${mug(1110, 620)}${photoFrame(1326, 512, 150, 135)}${rr(615, 742, 300, 48, "#5b6f78", 3, EDGE)}${rr(625, 748, 280, 36, "#27373e", 2)}${paper(634, 752, 110, 28, { rot: -2 })}${paper(760, 750, 120, 26, { rot: 2 })}${rr(600, 794, 340, 22, "url(#gWoodFront)", 2, EDGE)}${rr(740, 802, 60, 8, "url(#gMetal)", 4)}`;
const officeTitle = "Văn phòng tầng bảy: điện thoại bàn, bàn phím, cốc, khung ảnh và cửa thoát hiểm";
save("office_hub", officeBody(), officeTitle, 2200, 900, -600);

save(
  "guard_room",
  `${base()}${door(384, 148, 160, 590, { plaque: "KHO", bar: false })}${desk(106, 552, 1174, 190)}${phone(145, 553)}${rr(634, 104, 636, 335, "#0f1c23", 4, EDGE)}${Array.from({ length: 6 }, (_, i) => monitor(651 + (i % 3) * 201, 121 + Math.floor(i / 3) * 148, 183, 131, i)).join("")}${rr(894, 443, 120, 52, "url(#gMetalD)", 3, EDGE)}${rr(820, 491, 265, 18, "url(#gMetal)", 3, EDGE)}${keyboard(850, 468, 205, 22)}${rr(1110, 552, 151, 87, "url(#gMetalD)", 5, EDGE)}${rr(1110, 552, 151, 24, "url(#gMetal)", 5, EDGE)}${rr(1168, 590, 36, 16, "#10232e", 2)}<circle cx="1186" cy="598" r="4" fill="#8fa2a9"/>${rr(1250, 590, 10, 10, P.amber, 2)}${paper(300, 540, 90, 20, { rot: 3 })}${shadow(1467, 736, 120, 12, 0.5)}${rr(1370, 136, 194, 592, "url(#gMetalD)", 4, EDGE)}${[0, 1, 2].map((i) => `${rr(1382, 148 + i * 192, 170, 176, "url(#gMetal)", 3, EDGE)}${Array.from({ length: 5 }, (_, k) => ln(1400, 164 + i * 192 + k * 7, 1534, 164 + i * 192 + k * 7, "#3b4d56", 2.4, 0.8)).join("")}${rr(1496, 244 + i * 192, 24, 10, "#2a3a42", 3)}${rr(1470, 292 + i * 192, 70, 28, "#e8e1ce", 2)}${text(1505, 313 + i * 192, String(i + 1), 18, "#10232e")}`).join("")}${mat(640, 800, 320)}`,
  "Phòng bảo vệ: sáu màn hình camera, tủ khóa số và hộp khóa trên bàn",
);

const binder = (x, y, h, c) => `${rr(x, y - h, 14, h, c, 1.5, EDGE)}${rr(x + 3, y - h + 8, 8, 12, "#e6dfcd", 1, 'opacity=".75"')}`;
const shelfRow = (x0, x1, y, seed) => {
  const R = rng(seed);
  const cols = ["#7b6a58", "#566f78", "#8a5d50", "#6b7f66", "#8f8670", "#4e5f70"];
  let s = "";
  for (let x = x0; x < x1 - 16; x += 16) s += binder(x, y, 70 + Math.floor(R() * 40), cols[Math.floor(R() * cols.length)]);
  return s;
};
const archiveBox = (x, y, w, h, tag = "") => `${rr(x, y, w, h, "#b9a37f", 3, EDGE)}${rr(x, y, w, 16, "#a38c69", 3, EDGE)}${rr(x + w / 2 - 22, y + h * 0.4, 44, 28, "#e6dfcd", 2)}${tag}`;
save(
  "archive_room",
  `${base()}${rr(80, 100, 385, 464, "#13222a", 3, EDGE)}${shelfRow(100, 440, 548, 11)}${shelfRow(100, 440, 450, 5)}${archiveBox(332, 306 - 98, 108, 98)}${archiveBox(222, 306 - 74, 100, 74)}${archiveBox(144, 172, 160, 134, `${rr(168, 214, 112, 46, "#e6dfcd", 2)}${rr(176, 222, 40, 30, P.red, 2)}${text(248, 246, "0711", 24, "#2a1a14")}`)}${[100, 306, 450, 556].map((y) => rr(80, y - 2, 385, 12, "url(#gMetal)", 2, EDGE)).join("")}${rr(80, 100, 10, 464, "url(#gMetalD)", 2, EDGE)}${rr(455, 100, 10, 464, "url(#gMetalD)", 2, EDGE)}${desk(505, 551, 610, 176)}${rr(1010, 392, 82, 158, "url(#gMetalD)", 4, EDGE)}${rr(1022, 410, 58, 10, "#10232e", 2)}<circle cx="1051" cy="440" r="5" fill="#6fd39a"/>${shadow(860, 548, 110, 12, 0.5)}${rr(724, 352, 273, 193, "#c6c1b0", 8, EDGE)}${rr(742, 368, 237, 148, "url(#gScreen)", 6, 'stroke="#05100c" stroke-width="3"')}${[0, 1, 2, 3].map((i) => ln(762, 398 + i * 24, 940 - i * 28, 398 + i * 24, "#9fe0b8", 3, 0.75)).join("")}${text(764, 500, "&gt; _", 20, "#9fe0b8", "start")}<path d="M750 376L800 376L760 480Z" fill="#fff" opacity=".05"/>${rr(826, 545, 56, 14, "#b0ab99", 2, EDGE)}${keyboard(745, 588, 230, 56)}${paper(620, 640, 84, 56, { rot: -5 })}${desk(110, 675, 340, 75)}${phone(174, 580)}${door(1257, 237, 161, 501, { plaque: "TECH", bar: false })}${mat(640, 800, 320)}`,
  "Kho lưu trữ: kệ hồ sơ, thùng nhãn 0711, máy tính cũ và điện thoại",
);

const patchRows = [0, 1, 2, 3].map((i) => {
  const cords = [P.amber, P.red, P.blue].map((c, j) => `<path d="M${780 + j * 29} ${150 + i * 65}C${776 + j * 29} ${250 + i * 40} ${760 + j * 40} ${340 + i * 10} ${770 + j * 44} ${412}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".92"/>${rr(774 + j * 29, 138 + i * 65, 14, 16, c, 2, EDGE)}`).join("");
  return `${rr(746, 98 + i * 65, 156, 56, "#1b2a31", 2, EDGE)}${[0, 1, 2].map((j) => rr(774 + j * 29, 106 + i * 65, 14, 14, "#06100f", 2)).join("")}${cords}`;
}).join("");
save(
  "minh_room",
  `${base()}${rr(730, 63, 188, 344, "url(#gMetalD)", 5, EDGE)}${rr(744, 77, 160, 316, "#10202a", 3)}${patchRows}${rr(937, 144, 92, 158, "#02080c", 2, 'opacity=".4" filter="url(#blur)"')}${paper(934, 140, 92, 158, { rot: 1.5, fold: true })}${rr(950, 134, 62, 16, "#d9d1b5", 2, 'opacity=".8"')}${rack(1180, 150, 240, 367)}${shadow(1300, 520, 150, 12, 0.5)}${desk(122, 706, 400, 65)}${phone(180, 632, 1.0)}${mat(650, 712, 300, "LỐI RA")}${mat(40, 800, 240)}`,
  "Phòng kỹ thuật: bảng nối dây, giấy hướng dẫn và tủ máy chủ",
);

save("door_room", `${base()}${door(437, 77, 373, 661, { sign: "LỐI RA", plaque: "CỬA THOÁT HIỂM" })}${ln(927, 380, 812, 380, "#10232e", 7)}${ln(927, 380, 812, 380, "#46606a", 3)}${keypad(927, 210)}${mat(640, 800, 320)}`, "Cửa thoát hiểm và bàn phím nhập ba chữ số");

const titleBody = () => `${base()}${windowObj(970, 140, 430, 270)}${desk(850, 590, 720, 145)}${phone(1050, 465, 1.65)}${paper(1385, 620, 140, 80, { rot: 5 })}${plant(800, 369)}`;
const titleAlt = "Điện thoại bàn trong văn phòng tầng bảy";
save("title", titleBody(), titleAlt);

const titleMBody = () => `${rr(0, 0, 900, 1600, "url(#gWall)", 0)}${windowObj(195, 185, 555, 490)}${rr(0, 1260, 900, 340, "url(#gFloor)", 0)}${ln(0, 1260, 900, 1260, "#92aab4", 2, 0.3)}${desk(-25, 1180, 950, 150)}${phone(495, 995, 1.28)}${paper(214, 1205, 185, 78, { rot: -4 })}${plant(20, 960)}`;
const titleMAlt = "Điện thoại bàn, minh họa 2D";
writeFileSync(join(out, "title_m.svg"), frame(titleMBody(), titleMAlt, 900, 1600));

save("intro_1", `${base()}${desk(200, 500, 1200, 215)}${paper(580, 380, 380, 190, { rot: -2, fold: true })}${text(770, 440, "BÁO CÁO TAI NẠN", 22, "#2a2a28")}${phone(1030, 400, 1.3)}`, "Báo cáo tai nạn đặt trên bàn");
save("intro_2", `${base()}${door(570, 120, 440, 618, { plaque: "TẦNG 7" })}${rr(540, 380, 500, 22, P.red, 1, 'opacity=".9"')}${rr(540, 520, 500, 22, P.red, 1, 'opacity=".9"')}`, "Cánh cửa tầng bảy bị khóa");
save("intro_3", `${base()}${desk(150, 625, 1300, 110)}${phone(610, 230, 2.2)}`, "Điện thoại bàn vẫn hoạt động");
save("intro_4", `${base()}${keypad(665, 235)}${paper(320, 340, 210, 145, { rot: -4, fold: true })}`, "Bàn phím cửa đang chờ mật mã");
save("end_win", `${base()}${door(570, 120, 440, 618, { open: true, sign: "LỐI RA" })}${paper(250, 560, 240, 145, { rot: -3, fold: true })}`, "Cửa thoát hiểm đã mở và hồ sơ được giữ lại");
save("end_alarm", `${base()}${door(570, 120, 440, 618, { plaque: "TẦNG 7" })}${rr(540, 250, 500, 18, P.red, 1, 'opacity=".9"')}${rr(1170, 70, 120, 40, P.red, 6, 'opacity=".35" filter="url(#blur)"')}${rr(1180, 76, 100, 28, P.red, 6, EDGE)}${ln(300, 745, 1300, 745, P.red, 10, 0.8)}`, "Tầng bảy đang được bàn giao cho an ninh");
save("end_police", `${base()}${door(570, 120, 440, 618, { open: true, sign: "LỐI RA" })}${rr(1140, 540, 240, 150, "#0d1b23", 3, EDGE)}${rr(1152, 552, 216, 126, "url(#gNight)", 2)}${rr(1160, 600, 90, 10, "#4f7fe0", 3, 'opacity=".85"')}${rr(1262, 600, 90, 10, P.red, 3, 'opacity=".85"')}${paper(240, 530, 240, 145, { rot: -3, fold: true })}`, "Người chơi được đưa ra ngoài và giữ lại hồ sơ");

// Bản tĩnh (không hoạt ảnh) cho chế độ giảm chuyển động.
ANIM = false;
save("office_hub.static", officeBody(), officeTitle, 2200, 900, -600);
save("title.static", titleBody(), titleAlt);
writeFileSync(join(out, "title_m.static.svg"), frame(titleMBody(), titleMAlt, 900, 1600));
ANIM = true;

// ---------------- Vật phẩm ----------------
mkdirSync(join(out, "props"), { recursive: true });
const scrap = (w, h, seed) => {
  const R = rng(seed);
  const jag = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => `L${f(x0 + ((x1 - x0) * (i + 1)) / n + (R() - 0.5) * 7)} ${f(y0 + ((y1 - y0) * (i + 1)) / n + (R() - 0.5) * 7)}`).join("");
  const lines = Array.from({ length: Math.floor((h - 26) / 12) }, (_, i) => ln(30, 38 + i * 12, 30 + w - 50 - (i % 2) * 20, 38 + i * 12, "#6f7068", 1.6, 0.75)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">${DEFS}${rr(20, 26, w, h, "#02080c", 2, 'opacity=".4" filter="url(#blur)"')}<path d="M16 18L${16 + w} 18${jag(16 + w, 18, 16 + w - 4, 18 + h, 4)}${jag(16 + w - 4, 18 + h, 16, 18 + h - 3, 6)}${jag(16, 18 + h - 3, 16, 18, 4)}Z" fill="${P.paper}" stroke="#8d8672" stroke-width="1"/>${lines}</svg>\n`;
};
writeFileSync(join(out, "props/scrap_a.svg"), scrap(150, 90, 3));
writeFileSync(join(out, "props/scrap_b.svg"), scrap(120, 100, 9));
writeFileSync(join(out, "props/scrap_c.svg"), scrap(135, 85, 21));
const reel = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="19" fill="#2a2018" stroke="#05080a" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="9" fill="#e6dfcd"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M${cx} ${cy}L${f(cx + 9 * Math.cos((a * Math.PI) / 180))} ${f(cy + 9 * Math.sin((a * Math.PI) / 180))}" stroke="#2a2018" stroke-width="2.4"/>`).join("")}<circle cx="${cx}" cy="${cy}" r="3" fill="#2a2018"/>`;
writeFileSync(
  join(out, "props/cassette.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">${DEFS}${shadow(90, 122, 76, 8, 0.5)}<rect x="12" y="25" width="156" height="95" rx="7" fill="url(#gMetalD)" ${EDGE}/><rect x="22" y="33" width="136" height="60" rx="3" fill="#d8cfb8" stroke="#6b6552" stroke-width="1"/><rect x="30" y="38" width="120" height="14" rx="1" fill="#f1ead6"/><path d="M36 45H108" stroke="#7a2f22" stroke-width="2"/><rect x="44" y="56" width="92" height="30" rx="14" fill="#1a1612" stroke="#05080a" stroke-width="1.5"/>${reel(70, 71)}${reel(110, 71)}<path d="M36 100H144L136 120H44Z" fill="#9aa9ae" stroke="#05080a" stroke-opacity=".5" stroke-width="1.5"/><rect x="72" y="106" width="36" height="8" rx="2" fill="#1c262b"/><circle cx="22" cy="110" r="3" fill="#33444b"/><circle cx="158" cy="110" r="3" fill="#33444b"/></svg>\n`,
);

const scenesFile = "src/data/scenes.json";
let source = readFileSync(scenesFile, "utf8");
source = source.replaceAll(/\/assets\/art\/(?:pages|flat)\/([a-z_0-9]+?)(?:_m)?\.(?:webp|svg)/g, (_, name) => `/assets/art/flat/${name}.svg`);
source = source.replace('"mobile": "/assets/art/flat/title.svg"', '"mobile": "/assets/art/flat/title_m.svg"');
const sceneData = JSON.parse(source);
for (const page of sceneData.pages)
  for (const panel of page.panels) {
    if (panel.background.desktop.includes("/flat/") && !readFileSync(join("public", panel.background.desktop), "utf8").includes("<svg")) throw new Error(panel.id);
  }
writeFileSync(scenesFile, source);
const itemsFile = "src/data/items.ts";
let itemsSource = readFileSync(itemsFile, "utf8").replaceAll(/\/assets\/art\/(?:props|flat\/props)\/(scrap_[abc])\.(?:webp|svg)/g, (_, name) => `/assets/art/flat/props/${name}.svg`);
itemsSource = itemsSource.replace(/(cassette:\s*\{[^}]+icon: ")[^"]+/, "$1/assets/art/flat/props/cassette.svg");
writeFileSync(itemsFile, itemsSource);
console.log("Created 14 SVG scenes and 4 inventory illustrations; updated live scene references.");
