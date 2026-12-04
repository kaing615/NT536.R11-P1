import * as THREE from "three";

export interface LiveCctvController {
  textures: THREE.CanvasTexture[];
  update: (t: number, activeChannel: number, solved: boolean) => void;
  dispose: () => void;
}

export interface LiveTerminalController {
  texture: THREE.CanvasTexture;
  update: (t: number, solved: boolean) => void;
  dispose: () => void;
}

export interface LivePhoneLcdController {
  texture: THREE.CanvasTexture;
  update: (t: number, ringing: boolean) => void;
  dispose: () => void;
}

export interface LiveKeypadController {
  texture: THREE.CanvasTexture;
  update: (triesLeft: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

export function createWoodFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#222f37";
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let r = 0; r < 8; r++) {
    const y = r * plankH;
    const tone = r % 3 === 0 ? "#293841" : r % 3 === 1 ? "#24323b" : "#212e36";
    ctx.fillStyle = tone;
    ctx.fillRect(0, y, 512, plankH - 2);
    ctx.fillStyle = "#162027";
    ctx.fillRect(0, y + plankH - 2, 512, 2);
    const offset = (r % 3) * 148;
    ctx.fillRect((offset + 210) % 512, y, 2, plankH);
    ctx.strokeStyle = "rgba(255, 240, 210, 0.045)";
    ctx.lineWidth = 1;
    for (let g = 0; g < 5; g++) {
      ctx.beginPath();
      ctx.moveTo(0, y + 8 + g * 11);
      ctx.lineTo(512, y + 10 + g * 11);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallTexture(baseHex = "#344850", trimHex = "#1e2e36"): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, trimHex);
  grad.addColorStop(0.14, baseHex);
  grad.addColorStop(0.72, "#2e4149");
  grad.addColorStop(0.73, "#213239");
  grad.addColorStop(0.88, "#25373e");
  grad.addColorStop(1, trimHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural wainscoting rail & floor baseboard
  ctx.fillStyle = "rgba(223, 183, 121, 0.14)";
  ctx.fillRect(0, 184, 256, 2);
  ctx.fillStyle = "#142026";
  ctx.fillRect(0, 236, 256, 20);
  ctx.fillStyle = "rgba(223, 183, 121, 0.16)";
  ctx.fillRect(0, 234, 256, 2);

  // Faint vertical panel seams
  ctx.fillStyle = "rgba(10, 18, 22, 0.22)";
  ctx.fillRect(0, 14, 2, 170);
  ctx.fillRect(128, 14, 2, 170);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNightSkyTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#0b1722");
  sky.addColorStop(0.55, "#152b38");
  sky.addColorStop(1, "#224350");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  // Rain clouds & moon glow
  const moonGlow = ctx.createRadialGradient(115, 68, 6, 115, 68, 92);
  moonGlow.addColorStop(0, "rgba(208, 236, 244, 0.45)");
  moonGlow.addColorStop(0.35, "rgba(130, 185, 200, 0.18)");
  moonGlow.addColorStop(1, "rgba(16, 36, 46, 0)");
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = "rgba(225, 244, 248, 0.78)";
  ctx.beginPath();
  ctx.arc(115, 68, 12, 0, Math.PI * 2);
  ctx.fill();

  const horizonGlow = ctx.createLinearGradient(0, 170, 0, 256);
  horizonGlow.addColorStop(0, "rgba(78, 180, 196, 0)");
  horizonGlow.addColorStop(1, "rgba(223, 183, 121, 0.14)");
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 170, 512, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftDotTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 240, 205, 1)");
  grad.addColorStop(0.45, "rgba(255, 226, 168, 0.45)");
  grad.addColorStop(1, "rgba(255, 226, 168, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#263b40";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#8a7250";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.strokeStyle = "rgba(223, 183, 121, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 208, 208);
  for (let y = 36; y < 220; y += 16) {
    ctx.fillStyle = "rgba(18, 30, 35, 0.25)";
    ctx.fillRect(30, y, 196, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallClockTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#16242a";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#dcd2bd";
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5b6d72";
  ctx.lineWidth = 6;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r1 = i % 3 === 0 ? 84 : 92;
    const r2 = 100;
    ctx.strokeStyle = "#18242a";
    ctx.lineWidth = i % 3 === 0 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    ctx.lineTo(128 + Math.cos(a) * r2, 128 + Math.sin(a) * r2);
    ctx.stroke();
  }
  // 22:47 frozen forensic clock hands
  ctx.strokeStyle = "#101b22";
  ctx.lineCap = "round";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - 44, 128 - 32);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + 20, 128 + 76);
  ctx.stroke();
  ctx.fillStyle = "#c94c47";
  ctx.beginPath();
  ctx.arc(128, 128, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorGridTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#1d2d34";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#111b20";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(110, 210, 200, 0.06)";
  ctx.fillRect(8, 8, 48, 48);
  ctx.fillRect(136, 136, 48, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardStripTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = "#1a2429";
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = "#c99b49";
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDeskWoodTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#7c6348";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(45, 30, 18, 0.14)" : "rgba(255, 226, 184, 0.06)";
    ctx.fillRect(0, i * 7, 256, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(
  text: string,
  bgHex = "#bda477",
  fgHex = "#101b22",
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fgHex;
  ctx.font = "bold 46px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPaperTexture(lines: string[], header = "0711"): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = "#e8ddc4";
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = "#8a7c62";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 184);
  ctx.fillStyle = "#a1392c";
  ctx.font = "bold 20px Arial, sans-serif";
  ctx.fillText(header, 16, 32);
  ctx.fillStyle = "#2b251e";
  ctx.font = "15px Arial, sans-serif";
  lines.forEach((l, i) => ctx.fillText(l, 16, 64 + i * 26));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPhotoTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#213840";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#17272d";
  ctx.fillRect(0, 168, 256, 88);
  const heads = [
    { x: 74, y: 112, r: 20, body: "#46626a" },
    { x: 128, y: 102, r: 22, body: "#6d8177" },
    { x: 184, y: 116, r: 19, body: "#3a5159" },
  ];
  for (const h of heads) {
    ctx.fillStyle = h.body;
    ctx.beginPath();
    ctx.arc(h.x, h.y + 72, 34, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#d9c6a3";
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#111e25";
  ctx.fillRect(16, 16, 108, 28);
  ctx.fillStyle = "#dfb779";
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillText("ORION 07/11", 26, 35);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLiveCctvTextures(): LiveCctvController {
  const entries = Array.from({ length: 6 }, (_, idx) => {
    const [canvas, ctx] = makeCanvas(256, 192);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex, idx };
  });
  let lastDraw = -1;

  const update = (t: number, activeChannel: number, solved: boolean) => {
    if (t - lastDraw < 0.08 && lastDraw >= 0) return;
    lastDraw = t;
    const sec = Math.floor(t) % 60;
    const stamp = `22:47:${String(sec).padStart(2, "0")}`;

    for (const { ctx, tex, idx } of entries) {
      const selected = idx === activeChannel;
      ctx.fillStyle = solved ? "#0f2922" : selected ? "#142e2c" : "#0b1a1c";
      ctx.fillRect(0, 0, 256, 192);

      // Room wireframe silhouette inside feed
      ctx.strokeStyle = solved ? "#7dffbe" : selected ? "#8fe4d5" : "#4b7b76";
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 34, 204, 128);
      ctx.beginPath();
      ctx.moveTo(26, 34);
      ctx.lineTo(74, 68);
      ctx.lineTo(182, 68);
      ctx.lineTo(230, 34);
      ctx.moveTo(74, 68);
      ctx.lineTo(74, 134);
      ctx.lineTo(182, 134);
      ctx.lineTo(182, 68);
      ctx.stroke();

      // Moving silhouette on selected / unlocked cam
      const blipX = 96 + Math.sin(t * 0.9 + idx) * 28;
      ctx.fillStyle = solved ? "#6dffb0" : "#dfb779";
      ctx.fillRect(blipX, 94, 14, 34);

      // Moving scanline bar
      const scanY = ((t * 55 + idx * 32) % 192);
      ctx.fillStyle = "rgba(140, 255, 210, 0.14)";
      ctx.fillRect(0, scanY, 256, 12);

      // Label + REC indicator
      ctx.fillStyle = "#d9edd6";
      ctx.font = "bold 15px Arial, sans-serif";
      ctx.fillText(`CAM 0${idx + 1}`, 14, 22);
      ctx.fillStyle = "#9ec4b5";
      ctx.font = "13px Arial, sans-serif";
      ctx.fillText(stamp, 174, 22);

      if (Math.floor(t * 2 + idx) % 2 === 0 || solved) {
        ctx.fillStyle = solved ? "#6dffb0" : "#e25b55";
        ctx.beginPath();
        ctx.arc(236, 174, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (selected) {
        ctx.strokeStyle = "#dfb779";
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, 252, 188);
      }

      tex.needsUpdate = true;
    }
  };

  update(0, 0, false);
  return {
    textures: entries.map((e) => e.tex),
    update,
    dispose: () => entries.forEach((e) => e.tex.dispose()),
  };
}

export function createLiveTerminalTexture(): LiveTerminalController {
  const [canvas, ctx] = makeCanvas(320, 220);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastDraw = -1;

  const update = (t: number, solved: boolean) => {
    if (t - lastDraw < 0.25 && lastDraw >= 0) return;
    lastDraw = t;
    ctx.fillStyle = solved ? "#071f13" : "#07140d";
    ctx.fillRect(0, 0, 320, 220);
    ctx.fillStyle = solved ? "#7dffbe" : "#62d699";
    ctx.font = "bold 18px Arial, sans-serif";
    ctx.fillText("> ORION ARCHIVE v2.3", 18, 36);
    ctx.font = "15px Arial, sans-serif";
    ctx.fillText("> HỒ SƠ 0711", 18, 70);
    ctx.fillText(solved ? "> ĐÃ MỞ KHÓA: DUY" : "> TRẠNG THÁI: KHÓA", 18, 102);
    ctx.fillText(solved ? "> CỬA PHÒNG KỸ THUẬT: MỞ" : "> NHẬP TÊN NGƯỜI TRỰC", 18, 134);
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillRect(18, 162, 14, 20);
    }
    texture.needsUpdate = true;
  };

  update(0, false);
  return { texture, update, dispose: () => texture.dispose() };
}

export function createLivePhoneLcdTexture(): LivePhoneLcdController {
  const [canvas, ctx] = makeCanvas(256, 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastKey = "";

  const update = (t: number, ringing: boolean) => {
    const blink = Math.floor(t * 3) % 2;
    const key = `${ringing}-${ringing ? blink : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = ringing && blink ? "#213f30" : "#0e241d";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = ringing ? "#dfb779" : "#5e8f7b";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 92);
    ctx.fillStyle = ringing ? "#ffe3a3" : "#8dffc0";
    ctx.font = "bold 22px Arial, sans-serif";
    ctx.fillText(ringing ? "TIN NHAN MOI" : "ORION 7F", 18, 38);
    ctx.font = "16px Arial, sans-serif";
    ctx.fillText("101  102  103", 18, 72);
    texture.needsUpdate = true;
  };

  update(0, false);
  return { texture, update, dispose: () => texture.dispose() };
}

export function createLiveKeypadTexture(): LiveKeypadController {
  const [canvas, ctx] = makeCanvas(256, 112);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastTries = -1;

  const update = (triesLeft: number) => {
    if (triesLeft === lastTries) return;
    lastTries = triesLeft;
    ctx.fillStyle = "#0a1c17";
    ctx.fillRect(0, 0, 256, 112);
    ctx.strokeStyle = "#5c7d72";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 108);
    ctx.fillStyle = "#b3d8b8";
    ctx.font = "bold 24px Arial, sans-serif";
    ctx.fillText("NHẬP MÃ 3 SỐ", 34, 46);
    ctx.fillStyle = triesLeft <= 1 ? "#ff8a80" : "#dfb779";
    ctx.font = "18px Arial, sans-serif";
    ctx.fillText(`CÒN ${triesLeft} LẦN THỬ`, 58, 84);
    texture.needsUpdate = true;
  };

  update(3);
  return { texture, update, dispose: () => texture.dispose() };
}
