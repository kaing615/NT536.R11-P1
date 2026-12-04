import type { Game } from "@/engine/game";
import { sfx } from "@/engine/sfx";
import type { FirstPersonCamera } from "./fp-camera";
import { syncLivingScene } from "./living-scene";
import { openPropInspector } from "./prop-inspector";
import { spawnClickRipple, spawnFloatingNotice, triggerStageShake } from "./scene-motion";

export interface RoomPropState {
  lampOff: boolean;
  blindsUp: boolean;
  mugWarm: boolean;
  chairWobbleAt: number;
  cctvChannel: number;
  rackSweepAt: number;
  signFlickerAt: number;
}

const propState: RoomPropState = {
  lampOff: false,
  blindsUp: false,
  mugWarm: false,
  chairWobbleAt: 0,
  cctvChannel: 0,
  rackSweepAt: 0,
  signFlickerAt: 0,
};

export function getRoomPropState(): RoomPropState {
  return propState;
}

interface RoomPropDef {
  id: string;
  label: string;
  rect: { x: number; y: number; w: number; h: number };
  when?: (game: Game) => boolean;
  onActivate: (ctx: {
    game: Game;
    panelEl: HTMLElement;
    stageEl: HTMLElement | null;
    fp: FirstPersonCamera | undefined;
    cx: number;
    cy: number;
  }) => void;
}

const ROOM_PROPS: Record<string, RoomPropDef[]> = {
  office_wide: [
    {
      id: "prop_lamp",
      label: "Đèn bàn",
      rect: { x: 57, y: 44, w: 10, h: 20 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.lampOff = !propState.lampOff;
        sfx("switch");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "office_wide", game.save);
        spawnFloatingNotice(panelEl, cx, cy, propState.lampOff ? "Đèn: TẮT" : "Đèn: BẬT", "pickup");
        game.announce(propState.lampOff ? "Đã tắt đèn bàn" : "Đã bật đèn bàn");
      },
    },
    {
      id: "prop_blinds",
      label: "Dây kéo rèm sáo",
      rect: { x: 52.2, y: 11, w: 3.3, h: 27 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.blindsUp = !propState.blindsUp;
        sfx("blinds");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "office_wide", game.save);
        spawnFloatingNotice(
          panelEl,
          cx,
          cy,
          propState.blindsUp ? "Đã kéo rèm lên" : "Đã hạ rèm xuống",
          "pickup",
        );
        game.announce(propState.blindsUp ? "Đã kéo rèm sáo lên" : "Đã hạ rèm sáo xuống");
      },
    },
    {
      id: "prop_notice_board",
      label: "Bảng thông báo",
      rect: { x: 56, y: 16, w: 10.5, h: 17 },
      onActivate: ({ fp, cx, cy }) => {
        fp?.focusOn(cx, cy, 1.45);
        openPropInspector(
          {
            kind: "paper",
            stamp: "THÔNG BÁO NỘI BỘ",
            title: "Lịch bảo trì hệ thống khóa tầng 7",
            lines: [
              "Khung giờ khóa kiểm tra ban đêm: 22:47",
              "Người có quyền kích hoạt từ xa: Quản trị viên tầng",
              "Đường dây nội bộ 101, 102, 103 luôn duy trì nguồn dự phòng.",
            ],
            note: "Ghi chú dán mép: «Đừng quên cất bản sao vào tủ trước giờ kiểm tra.»",
          },
          () => fp?.releaseAutoFocus(),
        );
      },
    },
    {
      id: "prop_chair",
      label: "Ghế xoay",
      rect: { x: 46, y: 53.5, w: 10, h: 14 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.chairWobbleAt = Date.now();
        sfx("creak");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "office_wide", game.save);
        spawnFloatingNotice(panelEl, cx, cy, "Ghế vừa mới ngồi", "pickup");
        window.setTimeout(() => {
          if (living) syncLivingScene(living, "office_wide", game.save);
        }, 700);
        game.announce("Ghế xoay còn hơi ấm");
      },
    },
    {
      id: "prop_keyboard_after",
      label: "Bàn phím",
      rect: { x: 37, y: 71, w: 20, h: 11 },
      when: (g) => Boolean(g.save.flags.got_scrap_a),
      onActivate: ({ game, panelEl, cx, cy }) => {
        sfx("keytap");
        spawnFloatingNotice(panelEl, cx, cy, "Phím còn bụi giấy", "pickup");
        game.announce("Bàn phím đã lấy mảnh giấy bên dưới");
      },
    },
    {
      id: "prop_mug_after",
      label: "Cốc cà phê",
      rect: { x: 69, y: 67.5, w: 8, h: 15.5 },
      when: (g) => Boolean(g.save.flags.got_scrap_b),
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.mugWarm = !propState.mugWarm;
        sfx("clunk");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "office_wide", game.save);
        spawnFloatingNotice(panelEl, cx, cy, "Cà phê còn ấm", "pickup");
        game.announce("Cốc cà phê pha cách đây không lâu");
      },
    },
    {
      id: "prop_frame_after",
      label: "Khung ảnh",
      rect: { x: 86.2, y: 56, w: 6.5, h: 21 },
      when: (g) => Boolean(g.save.flags.got_scrap_c),
      onActivate: ({ fp, cx, cy }) => {
        fp?.focusOn(cx, cy, 1.5);
        openPropInspector(
          {
            kind: "photo",
            title: "Ảnh nhóm ca trực tầng 7",
            caption: "Ảnh chụp Khải, Minh và tổ kỹ thuật trước ngày 07/11.",
            backTitle: "MẶT SAU KHUNG ẢNH",
            backLines: [
              "07/11 — Minh báo tủ nối dây ở phòng kỹ thuật có người can thiệp.",
              "Tài khoản quản trị DUY truy cập lúc 22:45.",
              "Nếu cửa tầng 7 bị khóa, kiểm tra nhật ký trên máy lưu trữ.",
            ],
          },
          () => fp?.releaseAutoFocus(),
        );
      },
    },
  ],
  guard_wide: [
    {
      id: "prop_guard_kb",
      label: "Bàn phím camera",
      rect: { x: 41, y: 66, w: 18, h: 10 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.cctvChannel = (propState.cctvChannel + 1) % 6;
        sfx("beep");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "guard_wide", game.save);
        const cam = `CAM 0${propState.cctvChannel + 1}`;
        spawnFloatingNotice(panelEl, cx, cy, cam, "pickup");
        game.announce(`Chuyển góc nhìn ${cam}`);
      },
    },
    {
      id: "prop_guard_log",
      label: "Sổ trực ca",
      rect: { x: 59.5, y: 66, w: 8.5, h: 9 },
      onActivate: ({ fp, cx, cy }) => {
        fp?.focusOn(cx, cy, 1.48);
        openPropInspector(
          {
            kind: "paper",
            stamp: "SỔ TRỰC CA 07/11",
            title: "Ghi chép bàn giao của bảo vệ Khải",
            lines: [
              "22:30 — Nhận ca đêm, tầng 7 chỉ còn mình anh Minh ở phòng kỹ thuật.",
              "22:40 — Chuyển bản sao hồ sơ vào ngăn tủ số 3 cho an toàn.",
              "22:44 — Rời bàn trực ra thang máy đón người kiểm tra.",
            ],
            note: "Gạch chân bút đỏ: «Mã ca truy cập kho lưu trữ khớp giờ tôi rời phòng trực.»",
          },
          () => fp?.releaseAutoFocus(),
        );
      },
    },
    {
      id: "prop_guard_lockers_locked",
      label: "Tủ sắt trực ban (khóa)",
      rect: { x: 85, y: 14, w: 14, h: 76 },
      when: (g) => !g.save.flags.cctv_complete,
      onActivate: ({ game, panelEl, stageEl, cx, cy }) => {
        sfx("clunk");
        triggerStageShake(stageEl, "wrong");
        spawnFloatingNotice(panelEl, cx, cy, "Chưa mở khóa tủ", "pickup");
        game.announce("Cần kiểm tra trình tự camera trước khi mở ngăn tủ");
      },
    },
    {
      id: "prop_archive_door_locked",
      label: "Cửa kho lưu trữ (khóa)",
      rect: { x: 24, y: 16, w: 9, h: 42 },
      when: (g) => !g.save.flags.cctv_complete,
      onActivate: ({ game, panelEl, stageEl, cx, cy }) => {
        sfx("clunk");
        triggerStageShake(stageEl, "wrong");
        spawnFloatingNotice(panelEl, cx, cy, "Chốt cửa chưa nhả", "pickup");
        game.announce("Kiểm tra camera để tìm manh mối mở cửa kho");
      },
    },
  ],
  archive_wide: [
    {
      id: "prop_archive_shelves",
      label: "Kệ cặp hồ sơ",
      rect: { x: 6, y: 36, w: 22, h: 24 },
      onActivate: ({ fp, cx, cy }) => {
        fp?.focusOn(cx, cy, 1.45);
        openPropInspector(
          {
            kind: "paper",
            stamp: "KHO LƯU TRỮ TẦNG 7",
            title: "Mục lục tập hồ sơ 0711",
            lines: [
              "Tập A — Biên bản hiện trường gốc (đã chuyển sang bản điện tử).",
              "Tập B — Nhật ký chỉnh sửa bởi tài khoản quản trị DUY.",
              "Tập C — Sơ đồ đấu dây đường liên lạc nội bộ máy 103.",
            ],
            note: "Một số gáy bìa bị rút vội, còn kẹp nhãn ngày 07/11.",
          },
          () => fp?.releaseAutoFocus(),
        );
      },
    },
    {
      id: "prop_archive_kb",
      label: "Bàn phím lưu trữ",
      rect: { x: 44, y: 67, w: 16, h: 10 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        sfx("keytap");
        spawnFloatingNotice(panelEl, cx, cy, "Hệ thống đang chờ nhập", "pickup");
        game.announce("Bấm vào màn hình máy tính phía trên để đăng nhập");
      },
    },
    {
      id: "prop_tech_door_locked",
      label: "Cửa phòng kỹ thuật (khóa)",
      rect: { x: 78, y: 26, w: 11, h: 40 },
      when: (g) => !g.save.flags.terminal_complete,
      onActivate: ({ game, panelEl, stageEl, cx, cy }) => {
        sfx("clunk");
        triggerStageShake(stageEl, "wrong");
        spawnFloatingNotice(panelEl, cx, cy, "Chốt điện tử đóng", "pickup");
        game.announce("Cần đăng nhập máy tính kho lưu trữ để mở khóa cửa phòng kỹ thuật");
      },
    },
  ],
  hacker_wide: [
    {
      id: "prop_aux_rack",
      label: "Tủ chuyển mạch phụ",
      rect: { x: 70, y: 20, w: 16, h: 31 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.rackSweepAt = Date.now();
        sfx("beep");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "hacker_wide", game.save);
        spawnFloatingNotice(panelEl, cx, cy, "Quét tín hiệu phụ...", "pickup");
        window.setTimeout(() => {
          if (living) syncLivingScene(living, "hacker_wide", game.save);
        }, 1200);
        game.announce("Tủ chuyển mạch phụ đang truyền tải tín hiệu bình thường");
      },
    },
    {
      id: "prop_floor_conduit",
      label: "Hộp cáp sàn",
      rect: { x: 60.5, y: 68, w: 22, h: 20 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        sfx("click");
        spawnFloatingNotice(panelEl, cx, cy, "Dẫn về cửa thoát hiểm", "pickup");
        game.announce("Đường cáp từ tủ đấu dây chạy thẳng ra khóa điện cửa thoát hiểm");
      },
    },
  ],
  door_wide: [
    {
      id: "prop_exit_door_push",
      label: "Cánh cửa thoát hiểm",
      rect: { x: 27, y: 14, w: 26, h: 64 },
      onActivate: ({ game, panelEl, stageEl, cx, cy }) => {
        sfx("clunk");
        triggerStageShake(stageEl, "wrong");
        spawnFloatingNotice(panelEl, cx, cy, "Chốt từ đang khóa", "pickup");
        game.announce("Cánh cửa thép đang khóa chặt, cần nhập đủ 3 số trên bàn phím bên phải");
      },
    },
    {
      id: "prop_exit_sign",
      label: "Đèn biển thoát hiểm",
      rect: { x: 34, y: 7, w: 13, h: 6 },
      onActivate: ({ game, panelEl, cx, cy }) => {
        propState.signFlickerAt = Date.now();
        sfx("switch");
        const living = panelEl.querySelector<HTMLElement>(".panel-living");
        if (living) syncLivingScene(living, "door_wide", game.save);
        spawnFloatingNotice(panelEl, cx, cy, "Nguồn dự phòng: BẬT", "pickup");
        window.setTimeout(() => {
          if (living) syncLivingScene(living, "door_wide", game.save);
        }, 700);
        game.announce("Đèn chỉ dẫn thoát hiểm đang chạy nguồn dự phòng");
      },
    },
  ],
};

export function renderRoomProps(
  panelEl: HTMLElement,
  panelId: string,
  game: Game,
  stageEl: HTMLElement | null,
  fp: FirstPersonCamera | undefined,
): void {
  panelEl.querySelectorAll(".scene-object, .scene-object-tag").forEach((n) => n.remove());
  const defs = ROOM_PROPS[panelId];
  if (!defs?.length || game.save.stage === "title") return;

  for (const def of defs) {
    if (def.when && !def.when(game)) continue;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scene-object";
    btn.dataset.propBtn = def.id;
    btn.setAttribute("aria-label", def.label);
    btn.style.left = `${def.rect.x}%`;
    btn.style.top = `${def.rect.y}%`;
    btn.style.width = `${def.rect.w}%`;
    btn.style.height = `${def.rect.h}%`;

    const reticle = document.createElement("span");
    reticle.className = "scene-object-reticle";
    reticle.setAttribute("aria-hidden", "true");
    btn.append(reticle);

    const tag = document.createElement("span");
    tag.className = "scene-object-tag";
    tag.setAttribute("aria-hidden", "true");
    tag.textContent = def.label;
    const cx = def.rect.x + def.rect.w / 2;
    const cy = def.rect.y + def.rect.h / 2;
    tag.style.left = `${Math.max(12, Math.min(88, cx))}%`;
    tag.style.top = `${Math.max(12, Math.min(88, cy))}%`;

    btn.addEventListener("click", (ev) => {
      if (ev.detail > 0) {
        spawnClickRipple(panelEl, ev.clientX, ev.clientY, "prop");
      } else {
        const r = btn.getBoundingClientRect();
        spawnClickRipple(panelEl, r.left + r.width / 2, r.top + r.height / 2, "prop");
      }
      def.onActivate({ game, panelEl, stageEl, fp, cx, cy });
    });

    panelEl.append(btn, tag);
  }
}
