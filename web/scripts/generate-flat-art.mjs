/** Original, editable SVG illustrations. Coordinates match the game's existing hotspots. */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const out = "public/assets/art/flat";
mkdirSync(out, { recursive: true });
const c = { wall: "#263d4b", floor: "#172a36", ink: "#10232e", line: "#7d969f", paper: "#e5dfcf", amber: "#e8b367", wood: "#8c7460", light: "#acc5c8", blue: "#547986", red: "#bb6b59" };
const rect = (x, y, w, h, fill, stroke = c.ink, radius = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>`;
const line = (x1, y1, x2, y2, color = c.line, width = 4) => `<path d="M${x1} ${y1}H${x2}" fill="none" stroke="${color}" stroke-width="${width}"/>`.replace(`H${x2}`, `L${x2} ${y2}`);
const label = (x, y, text, size = 22, fill = c.paper, anchor = "start") => `<text x="${x}" y="${y}" fill="${fill}" font-family="Arial, sans-serif" font-size="${size}" text-anchor="${anchor}">${text}</text>`;
const paper = (x, y, w = 115, h = 62, folded = false) => `<g>${rect(x, y, w, h, c.paper)}${folded ? `<path d="M${x + w - 24} ${y}v24h24" fill="#c5bdab" stroke="${c.ink}" stroke-width="3"/>` : ""}${[0, 1, 2].map(i => line(x + 14, y + 18 + i * 13, x + w - 22, y + 18 + i * 13, "#8a8c82", 3)).join("")}</g>`;
const desk = (x, y, w, h) => `<g>${rect(x + 20, y + h - 15, 35, 100, c.wood)}${rect(x + w - 55, y + h - 15, 35, 100, c.wood)}${rect(x, y, w, h, c.wood)}${line(x + 12, y + 16, x + w - 12, y + 16, "#b09a7c")}</g>`;
const phone = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${rect(0, 20, 245, 150, "#536b74", c.ink, 12)}${rect(90, 35, 125, 33, "#b1c9b8")}${Array.from({ length: 12 }, (_, i) => rect(96 + i % 3 * 37, 81 + Math.floor(i / 3) * 19, 27, 13, "#a5b5b5")).join("")}<path d="M34 48C8 90 8 120 37 147" fill="none" stroke="${c.ink}" stroke-width="31" stroke-linecap="round"/><path d="M34 48C8 90 8 120 37 147" fill="none" stroke="#91a3a5" stroke-width="20" stroke-linecap="round"/><path d="M15 155c-50 18-15 30-35 45s-40 0-55 20" fill="none" stroke="#9dafae" stroke-width="5"/>${line(107, 50, 186, 50, "#526b5b", 3)}</g>`;
const door = (x, y, w, h, text = "", opened = false) => `<g>${rect(x - 12, y - 12, w + 24, h + 24, "#172f3b", c.line)}${rect(x, y, w, h, opened ? "#a8b9b3" : "#455b64")}${rect(x + w - 36, y + h * .52, 24, 9, c.amber)}${text ? label(x + w / 2, y + 51, text, 23, c.paper, "middle") : ""}${rect(x + w * .22, y + h * .27, w * .56, h * .19, c.amber)}${line(x + w * .34, y + h * .36, x + w * .66, y + h * .36, c.ink, 7)}<path d="M${x + w * .43} ${y + h * .32}l${-w * .09} ${h * .04}l${w * .09} ${h * .04}" fill="none" stroke="${c.ink}" stroke-width="6"/></g>`;
const plant = (x, y) => `<g>${rect(x + 16, y + 100, 100, 85, "#ba8f69")}<path d="M65 110C20 100 0 60 26 45c24-12 44 30 42 54C55 40 67 0 91 9s16 63-20 95c31-51 65-62 75-40s-32 46-75 46" transform="translate(${x} ${y})" fill="#6f9484" stroke="${c.ink}" stroke-width="4"/></g>`;
const arrow = (x, y, direction = "left") => `<g transform="translate(${x} ${y}) scale(${direction === "left" ? 1 : -1} 1)"><path d="M55 0H-55l30-20M-55 0l30 20" fill="none" stroke="${c.light}" stroke-width="7" stroke-linecap="square"/></g>`;
const base = () => `${rect(0, 0, 1600, 900, c.wall, c.wall, 0)}${rect(0, 750, 1600, 150, c.floor, c.floor, 0)}${line(0, 748, 1600, 748, c.line, 5)}${[150, 470, 790, 1110, 1430].map(x => line(x, 750, x, 900, "#29414d", 2)).join("")}${rect(40, 28, 1520, 12, "#657c83", c.wall)}${rect(1175, 45, 175, 18, c.amber, c.wall)}`;
const frame = (body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
const save = (name, body, title) => writeFileSync(join(out, `${name}.svg`), frame(body, title));

const office = `${base()}${rect(245, 75, 555, 350, "#17313f", c.line)}${line(520, 78, 520, 422, c.line, 7)}${line(249, 245, 798, 245, c.line, 7)}${[0, 1, 2, 3].map(i => rect(284 + i * 122, 285 - i % 2 * 35, 70, 128 + i % 2 * 35, "#314f5c", "#314f5c")).join("")}${door(948, 112, 275, 422, "LỐI RA")}${door(18, 405, 92, 333)}${plant(58, 223)}${desk(150, 560, 1330, 230)}${phone(178, 522)}${rect(495, 610, 370, 92, "#42545c")}${Array.from({ length: 30 }, (_, i) => rect(512 + i % 10 * 32, 625 + Math.floor(i / 10) * 20, 23, 12, "#9aa9aa")).join("")}${paper(548, 685, 132, 33)}${rect(1110, 620, 90, 104, "#b7906b", c.ink, 12)}<path d="M1200 640c48-8 48 60 0 52" fill="none" stroke="${c.ink}" stroke-width="13"/>${paper(1134, 581, 48, 63)}${rect(1326, 512, 150, 135, "#bcad90")}${rect(1342, 526, 118, 99, "#75979c")}<path d="M1345 620l35-49 32 29 26-44 22 64" fill="#d2ceb8"/>${paper(1437, 550, 35, 48)}${rect(615, 742, 300, 58, "#557268")}${label(765, 782, "BÀN LÀM VIỆC", 16, "#dbe3d9", "middle")}`;
save("office_hub", office, "Văn phòng, điện thoại, bàn phím, cốc và cửa thoát hiểm");
const guard = `${base()}${door(390, 148, 130, 417, "KHO")}${desk(106, 552, 1174, 190)}${phone(145, 553)}${rect(634, 104, 636, 335, "#0c222d", c.line)}${[0, 1, 2, 3, 4, 5].map(i => `<g>${rect(651 + i % 3 * 201, 121 + Math.floor(i / 3) * 148, 183, 131, "#47626d")}${line(666 + i % 3 * 201, 213 + Math.floor(i / 3) * 148, 820 + i % 3 * 201, 213 + Math.floor(i / 3) * 148, "#819ba1", 3)}</g>`).join("")}${rect(894, 443, 120, 52, "#3c535f")}${rect(820, 491, 265, 18, "#82999f")}${rect(1370, 136, 194, 592, "#607783")}${[0, 1, 2].map(i => `${rect(1382, 151 + i * 187, 170, 172, "#455d6a")}${rect(1502, 210 + i * 187, 23, 12, c.amber)}${label(1404, 198 + i * 187, String(i + 1), 28)}`).join("")}${rect(1110, 552, 151, 87, "#596870")}${rect(1164, 581, 49, 10, c.amber)}${arrow(800, 835)}`;
save("guard_room", guard, "Phòng bảo vệ với sáu màn hình camera và tủ hồ sơ");
const files = (x, y, count) => Array.from({ length: count }, (_, i) => `${rect(x + i * 42, y, 31, 122, i % 3 ? "#8e9e9d" : "#bca482")}${line(x + i * 42 + 8, y + 30, x + i * 42 + 23, y + 30, c.paper, 4)}`).join("");
const archive = `${base()}${rect(80, 100, 385, 464, "#455e67")}${rect(95, 115, 355, 145, c.ink)}${rect(95, 288, 355, 120, c.ink)}${files(112, 292, 8)}${rect(95, 440, 355, 106, c.ink)}${files(112, 445, 8)}${rect(147, 180, 164, 124, c.paper)}${rect(166, 200, 64, 41, c.red)}${label(175, 228, "0711", 20, c.ink)}${desk(505, 551, 610, 176)}${rect(724, 352, 273, 193, "#758d95")}${rect(740, 367, 241, 149, "#183b37")}${[0, 1, 2, 3].map(i => line(762, 398 + i * 25, 944 - i % 2 * 40, 398 + i * 25, "#97b7a4", 4)).join("")}${rect(833, 550, 48, 42, "#677c83")}${rect(766, 590, 183, 14, "#9caeae")}${desk(110, 675, 340, 75)}${phone(174, 580)}${door(1257, 237, 161, 369, "TECH")}${arrow(800, 835)}`;
save("archive_room", archive, "Kho lưu trữ, máy tính và thùng hồ sơ nhãn đỏ");
const hacker = `${base()}${rect(730, 63, 188, 344, "#607783")}${rect(746, 82, 156, 305, c.ink)}${[0, 1, 2, 3].map(i => `${rect(766, 104 + i * 65, 115, 44, "#455e68")}${[0, 1, 2].map(j => rect(780 + j * 29, 116 + i * 65, 18, 18, [c.amber, c.red, c.blue][j])).join("")}`).join("")}${paper(937, 144, 90, 156, true)}${line(940, 140, 1018, 140, c.amber, 7)}${desk(122, 706, 400, 65)}${phone(180, 632, 1.0)}${rect(1180, 150, 240, 367, "#3a535f")}${[0, 1, 2, 3, 4].map(i => line(1197, 180 + i * 64, 1400, 180 + i * 64, "#79929a", 4)).join("")}${rect(655, 692, 296, 115, "#395763")}${label(803, 738, "LỐI RA", 23, c.paper, "middle")}${arrow(803, 774, "right")}${arrow(160, 835)}`;
save("minh_room", hacker, "Phòng kỹ thuật với tủ nối dây và tờ hướng dẫn");
const keypad = (x, y) => `${rect(x, y, 265, 414, "#6d838d")}${rect(x + 22, y + 24, 221, 58, "#1c3a34")}${label(x + 130, y + 65, "_  _  _", 33, c.light, "middle")}${Array.from({ length: 12 }, (_, i) => `${rect(x + 24 + i % 3 * 76, y + 110 + Math.floor(i / 3) * 64, 64, 51, "#b6c0bb")}${label(x + 56 + i % 3 * 76, y + 145 + Math.floor(i / 3) * 64, String([1, 2, 3, 4, 5, 6, 7, 8, 9, "X", 0, "OK"][i]), 23, c.ink, "middle")}`).join("")}`;
const exit = `${base()}${door(437, 77, 373, 637, "CỬA THOÁT HIỂM")}${keypad(927, 210)}${line(925, 397, 815, 397, c.amber, 6)}${arrow(800, 835)}`;
save("door_room", exit, "Cửa thoát hiểm và bàn phím nhập ba chữ số");
save("title", `${base()}${rect(970, 140, 430, 270, "#17313f", c.line)}${line(1185, 140, 1185, 410, c.line, 6)}${desk(850, 590, 720, 145)}${phone(1050, 465, 1.65)}${paper(1385, 620, 140, 80)}${plant(800, 369)}`, "Điện thoại bàn trong văn phòng tầng bảy");
writeFileSync(join(out, "title_m.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600"><title>Điện thoại bàn, minh họa 2D</title>${rect(0, 0, 900, 1600, c.wall, c.wall)}${rect(195, 185, 555, 490, "#17313f", c.line)}${line(470, 185, 470, 675, c.line, 6)}${line(195, 435, 750, 435, c.line, 6)}${rect(0, 1260, 900, 340, c.floor, c.floor)}${desk(-25, 1180, 950, 150)}${phone(495, 995, 1.28)}${paper(214, 1205, 185, 78)}${plant(20, 1040)}</svg>\n`);
save("intro_1", `${base()}${desk(200, 500, 1200, 215)}${paper(580, 390, 380, 170, true)}${phone(1030, 400, 1.3)}${label(620, 480, "BÁO CÁO TAI NẠN", 23, c.ink)}`, "Báo cáo tai nạn đặt trên bàn");
save("intro_2", `${base()}${door(570, 120, 440, 620, "TẦNG 7")}${rect(644, 48, 280, 25, c.red)}`, "Cánh cửa tầng bảy bị khóa");
save("intro_3", `${base()}${desk(150, 625, 1300, 110)}${phone(610, 230, 2.2)}`, "Điện thoại bàn vẫn hoạt động");
save("intro_4", `${base()}${keypad(665, 235)}${paper(320, 340, 210, 145, true)}`, "Bàn phím cửa đang chờ mật mã");
save("end_win", `${base()}${door(570, 120, 440, 620, "LỐI RA", true)}${paper(250, 550, 240, 145, true)}`, "Cửa thoát hiểm đã mở và hồ sơ được giữ lại");
save("end_alarm", `${base()}${door(570, 120, 440, 620, "TẦNG 7")}${rect(645, 55, 280, 24, c.red)}${line(370, 740, 1240, 740, c.red, 12)}`, "Tầng bảy đang được bàn giao cho an ninh");
save("end_police", `${base()}${door(570, 120, 440, 620, "LỐI RA", true)}${rect(1160, 580, 215, 160, "#56798d")}${rect(1185, 610, 164, 35, c.light)}${paper(240, 530, 240, 145, true)}`, "Người chơi được đưa ra ngoài và giữ lại hồ sơ");
mkdirSync(join(out, "props"), { recursive: true });
for (const [name, width, height] of [["scrap_a", 150, 90], ["scrap_b", 120, 100], ["scrap_c", 135, 85]]) {
  writeFileSync(join(out, "props", `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">${paper(15, 18, width, height, true)}</svg>\n`);
}
writeFileSync(join(out, "props/cassette.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">${rect(12, 25, 156, 95, "#79919b")}${rect(26, 40, 128, 55, c.ink)}<circle cx="58" cy="67" r="17" fill="${c.paper}"/><circle cx="122" cy="67" r="17" fill="${c.paper}"/>${line(58, 67, 122, 67, c.line, 5)}${rect(63, 103, 54, 9, c.amber)}</svg>\n`);

const scenesFile = "src/data/scenes.json";
let source = readFileSync(scenesFile, "utf8");
source = source.replaceAll(/\/assets\/art\/(?:pages|flat)\/([a-z_0-9]+?)(?:_m)?\.(?:webp|svg)/g,
  (_, name) => `/assets/art/flat/${name}.svg`);
source = source.replace('"mobile": "/assets/art/flat/title.svg"', '"mobile": "/assets/art/flat/title_m.svg"');
const sceneData = JSON.parse(source);
for (const page of sceneData.pages) for (const panel of page.panels) {
  if (panel.background.desktop.includes("/flat/") && !readFileSync(join("public", panel.background.desktop), "utf8").includes("<svg")) throw new Error(panel.id);
}
writeFileSync(scenesFile, source);
const itemsFile = "src/data/items.ts";
let itemsSource = readFileSync(itemsFile, "utf8").replaceAll(/\/assets\/art\/(?:props|flat\/props)\/(scrap_[abc])\.(?:webp|svg)/g,
  (_, name) => `/assets/art/flat/props/${name}.svg`);
itemsSource = itemsSource.replace(/(cassette:\s*\{[^}]+icon: ")[^"]+/, '$1/assets/art/flat/props/cassette.svg');
writeFileSync(itemsFile, itemsSource);
console.log("Created 14 original SVG scenes and 4 inventory illustrations; updated live scene references.");
