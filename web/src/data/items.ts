import type { InventoryItem } from "@/engine/types";

/** Catalog vật phẩm. Tên mảnh giấy theo nơi tìm thấy — không lộ thứ tự ghép. */
export const ITEMS: Record<string, InventoryItem> = {
  scrap_a: {
    id: "scrap_a",
    name: "Mảnh giấy (bàn phím)",
    description: "«DANH BẠ NỘI BỘ · T7 / 100 — Cửa ch…»",
    icon: "/assets/art/props/scrap_a.webp",
  },
  scrap_b: {
    id: "scrap_b",
    name: "Mảnh giấy (cốc)",
    description: "«…ính / 101 — Bảo v…»",
    icon: "/assets/art/props/scrap_b.webp",
  },
  scrap_c: {
    id: "scrap_c",
    name: "Mảnh giấy (khung ảnh)",
    description: "«…ệ / 102 — Kho · 103 — M.»",
    icon: "/assets/art/props/scrap_c.webp",
  },
  cassette: {
    id: "cassette",
    name: "Máy cassette",
    description: "Lấy từ ngăn tủ số 3 — manh mối âm thanh.",
    icon: "/assets/art/props/scrap_a.webp",
  },
};
