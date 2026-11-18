#!/usr/bin/env node
/** Sinh placeholder art (ffmpeg) — thay bằng tranh AI/thật cùng tên file. */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = join(root, "public/assets/art/pages");
const props = join(root, "public/assets/art/props");
const ui = join(root, "public/assets/art/ui");
for (const d of [pages, props, ui]) mkdirSync(d, { recursive: true });

function ff(args) {
  const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], {
    encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(r.stderr || "ffmpeg fail");
}

function page(id, label, bg, accent, w, h, out) {
  const vf = [
    `drawbox=x=0:y=0:w=${w}:h=${h}:color=0x${bg}:t=fill`,
    `drawbox=x=24:y=24:w=${w - 48}:h=${h - 48}:color=0x${accent}@0.4:t=6`,
    `drawtext=text='ORION':x=(w-text_w)/2:y=h*0.36:fontsize=${Math.round(h * 0.06)}:fontcolor=0x${accent}:font=Sans`,
    `drawtext=text='${label}':x=(w-text_w)/2:y=h*0.5:fontsize=${Math.round(h * 0.04)}:fontcolor=0xd7dde8:font=Sans`,
    `drawtext=text='${id}':x=(w-text_w)/2:y=h*0.6:fontsize=${Math.round(h * 0.028)}:fontcolor=0x8b97a8:font=Sans`,
  ].join(",");
  ff([
    "-f",
    "lavfi",
    "-i",
    `color=c=0x${bg}:s=${w}x${h}:d=0.05`,
    "-frames:v",
    "1",
    "-vf",
    vf,
    "-c:v",
    "libwebp",
    "-quality",
    "70",
    out,
  ]);
}

function prop(id, label, bg, accent, out) {
  const w = 256;
  const h = 256;
  const vf = [
    `drawbox=x=0:y=0:w=${w}:h=${h}:color=0x00000000:t=fill`,
    `drawbox=x=16:y=16:w=${w - 32}:h=${h - 32}:color=0x${bg}@0.85:t=fill`,
    `drawbox=x=16:y=16:w=${w - 32}:h=${h - 32}:color=0x${accent}:t=4`,
    `drawtext=text='${label}':x=(w-text_w)/2:y=(h-text_h)/2:fontsize=28:fontcolor=0x${accent}:font=Sans`,
  ].join(",");
  // webp with alpha via lavfi color + format
  ff([
    "-f",
    "lavfi",
    "-i",
    `color=c=0x${bg}:s=${w}x${h}:d=0.05`,
    "-frames:v",
    "1",
    "-vf",
    vf,
    "-c:v",
    "libwebp",
    "-quality",
    "75",
    out,
  ]);
}

const PAGES = [
  ["title", "Tieu de", "0a121c", "e08a3c"],
  ["intro_1", "Intro 1 laptop", "0c1420", "3d9aaa"],
  ["intro_2", "Intro 2 den do", "1a080c", "d9534f"],
  ["intro_3", "Intro 3 loa", "0a1820", "3d9aaa"],
  ["intro_4", "Intro 4 dien thoai", "101820", "e08a3c"],
  ["office_hub", "Van phong hub", "0e1622", "2a6f7a"],
];

const PROPS = [
  ["phone", "PHONE", "1a2430", "e08a3c"],
  ["keyboard", "KEYS", "1a2430", "8b97a8"],
  ["mug", "MUG", "243018", "e08a3c"],
  ["photo_frame", "PHOTO", "241a18", "d7dde8"],
  ["scrap_a", "A", "f3f0e8", "141414"],
  ["scrap_b", "B", "f3f0e8", "141414"],
  ["scrap_c", "C", "f3f0e8", "141414"],
];

if (spawnSync("ffmpeg", ["-version"]).status !== 0) {
  console.error("Can ffmpeg");
  process.exit(1);
}

for (const [id, label, bg, accent] of PAGES) {
  page(id, label, bg, accent, 1280, 720, join(pages, `${id}.webp`));
  page(id, label, bg, accent, 720, 1280, join(pages, `${id}_m.webp`));
  console.log("page", id);
}
for (const [id, label, bg, accent] of PROPS) {
  prop(id, label, bg, accent, join(props, `${id}.webp`));
  console.log("prop", id);
}

if (!existsSync(join(ui, "favicon.svg"))) {
  writeFileSync(
    join(ui, "favicon.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0a0e14"/><text x="32" y="40" text-anchor="middle" fill="#e08a3c" font-size="18" font-family="sans-serif">OR</text></svg>\n`,
  );
}
writeFileSync(
  join(pages, "README.txt"),
  "Placeholder pages — replace with AI/hand art using the same filenames (Phụ lục C).\n",
);
console.log("OK");
