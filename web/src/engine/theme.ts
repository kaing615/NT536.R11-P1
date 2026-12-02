/** Visual directions from PR #12, on the shared noir scene and accessible layout. */
export const THEME_IDS = ["dossier", "section", "canon", "acetate", "exit"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const THEMES: Record<ThemeId, { label: string; blurb: string }> = {
  dossier: { label: "Hồ Sơ 0711", blurb: "Giấy kem, dấu đỏ và tiêu đề có chân. Giao diện mặc định." },
  section: { label: "Mặt Cắt Tòa Nhà", blurb: "Nền than chì và ánh đèn hổ phách." },
  canon: { label: "Tối giản", blurb: "Nền mực xanh, chữ rõ và ít màu nhấn." },
  acetate: { label: "Sổ Tay Tab Acetate", blurb: "Giấy sáng với dấu trang màu đồng." },
  exit: { label: "Lối Thoát Nạn", blurb: "Xanh biển chỉ dẫn và chữ trắng ngà." },
};

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_IDS.some(id => id === value);
}

export function themeOf(settings: { theme?: ThemeId }): ThemeId {
  return isThemeId(settings.theme) ? settings.theme : "dossier";
}
