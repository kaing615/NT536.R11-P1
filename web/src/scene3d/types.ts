import type * as THREE from "three";
import type { SaveData, StageId } from "@/engine/types";

export type RoomPageId =
  | "page_office"
  | "page_guard"
  | "page_archive"
  | "page_hacker"
  | "page_door";

export type DoorId = "guard" | "archive" | "tech" | "exit_office" | "exit_tech";

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  doorId?: DoorId;
}

export interface Interactable3D {
  id: string;
  room: RoomPageId;
  label: string;
  kind: "hotspot" | "prop";
  hotspotIds?: string[];
  object: THREE.Object3D;
  anchor: THREE.Vector3;
  onPropInteract?: () => void;
  /** Optional custom highlight targets (defaults to all meshes under object). */
  highlightMeshes?: THREE.Mesh[];
}

export interface Door3D {
  id: DoorId;
  pivot: THREE.Object3D;
  openAngle: number;
  closedAngle: number;
  ledMat: THREE.MeshStandardMaterial;
  unlocked: boolean;
  currentAngle: number;
}

export interface RoomZone {
  pageId: RoomPageId;
  stage: StageId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  spawn: { x: number; z: number; yaw: number; pitch: number };
}

export interface World3DController {
  syncState: (save: SaveData, currentPageId: string, teleportIfChanged?: boolean) => void;
  teleportToRoom: (pageId: string) => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}
