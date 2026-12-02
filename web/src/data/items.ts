import type { InventoryItem } from "@/engine/types";
import { assetUrl } from "@/engine/assets";

/** Catalog vật phẩm. Tên mảnh giấy theo nơi tìm thấy — không lộ thứ tự ghép. */
export const ITEMS: Record<string, InventoryItem> = {
  scrap_a: {
    id: "scrap_a",
    name: "Mảnh giấy (bàn phím)",
    description: "«DANH BẠ NỘI BỘ, T7 / 100 — Cửa ch…»",
    icon: assetUrl("/assets/art/flat/props/scrap_a.svg"),
  },
  scrap_b: {
    id: "scrap_b",
    name: "Mảnh giấy (cốc)",
    description: "«…ính / 101 — Bảo v…»",
    icon: assetUrl("/assets/art/flat/props/scrap_b.svg"),
  },
  scrap_c: {
    id: "scrap_c",
    name: "Mảnh giấy (khung ảnh)",
    description: "«…ệ / 102 — Kho, 103 — M.»",
    icon: assetUrl("/assets/art/flat/props/scrap_c.svg"),
  },
  cassette: {
    id: "cassette",
    name: "Máy cassette",
    description: "Lấy từ ngăn tủ số 3 — manh mối âm thanh.",
    icon: assetUrl("/assets/art/flat/props/cassette.svg"),
  },
};
