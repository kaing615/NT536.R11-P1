import type { InventoryItem } from "@/engine/types";

/** Catalog vật phẩm. */
export const ITEMS: Record<string, InventoryItem> = {
  scrap_a: {
    id: "scrap_a",
    name: "Mảnh danh bạ A",
    description: "Góc giấy xé: …100 Cửa…",
    icon: "/assets/art/props/scrap_a.webp",
  },
  scrap_b: {
    id: "scrap_b",
    name: "Mảnh danh bạ B",
    description: "Góc giấy: 101 Bảo vệ…",
    icon: "/assets/art/props/scrap_b.webp",
  },
  scrap_c: {
    id: "scrap_c",
    name: "Mảnh danh bạ C",
    description: "Góc giấy: 102 Kho · 103 M.",
    icon: "/assets/art/props/scrap_c.webp",
  },
  cassette: {
    id: "cassette",
    name: "Máy cassette",
    description: "Lấy từ ngăn tủ số 3 — manh mối âm thanh.",
    icon: "/assets/art/props/scrap_a.webp",
  },
};
