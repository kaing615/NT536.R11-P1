import type { SaveData } from "./types";
import { ITEMS } from "@/data/items";

export function addItem(save: SaveData, itemId: string): boolean {
  if (!ITEMS[itemId]) return false;
  if (save.inventory.includes(itemId)) return false;
  save.inventory.push(itemId);
  return true;
}

export function listItems(save: SaveData) {
  return save.inventory.map((id) => ITEMS[id]).filter(Boolean);
}

export function getItem(itemId: string) {
  return ITEMS[itemId];
}
