import type { ThemeId } from "./types";

export const THEME_IDS: ThemeId[] = ["exit", "dossier", "acetate", "section", "canon"];

export const THEMES: Record<ThemeId, { label: string; blurb: string }> = {
  exit: {
    label: "Lối Thoát Nạn",
    blurb: "Biển báo thoát hiểm men thép, chữ hoa dày, nút là mũi tên chỉ lối.",
  },
  dossier: {
    label: "Hồ Sơ 0711",
    blurb: "Tập hồ sơ giấy bìa cứng: phiếu giấy kem, tem đỏ, chữ có chân.",
  },
  acetate: {
    label: "Sổ Tay Tab Acetate",
    blurb: "Sách hướng dẫn có tab màu dọc mép; mỗi bảng là một lá acetate đục.",
  },
  section: {
    label: "Mặt Cắt Tòa Nhà",
    blurb: "Bản vẽ mặt cắt: nét mảnh, nền than chì, ánh đèn hổ phách.",
  },
  canon: {
    label: "Tối giản",
    blurb: "Nền tối, nút vuông sạch, một màu nhấn hổ phách.",
  },
};

export function defaultThemeId(): ThemeId {
  return "exit";
}

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === "string" && (THEME_IDS as string[]).includes(v);
}

export function themeOf(settings: { theme?: ThemeId }): ThemeId {
  return isThemeId(settings.theme) ? settings.theme : defaultThemeId();
}
