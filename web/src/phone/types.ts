export type PhoneLcdState =
  | "idle"
  | "connecting"
  | "registering"
  | "ready"
  | "dialing"
  | "ringing"
  | "talking"
  | "ended"
  | "offline"
  | "error";

export type PhoneMode = "sip" | "offline";

export interface SipAccount {
  id: string;
  webrtcUser: string;
  password: string;
  callerId: string;
  displayName: string;
  wssUrl: string;
  sipDomain: string;
}

export interface PhoneConfig {
  /** URL lease backend; rỗng = chọn ngẫu nhiên từ accounts.json */
  leaseUrl: string;
  leaseToken: string;
  /** event-bridge WS, vd. ws://127.0.0.1:8788/ws/events */
  bridgeWsUrl: string;
  bridgeToken: string;
  /** Ép offline */
  forceOffline: boolean;
  /** Client-validated door khi không có bridge */
  doorClientFallback: boolean;
}

export const DEFAULT_PHONE_CONFIG: PhoneConfig = {
  leaseUrl: import.meta.env.VITE_LEASE_URL ?? "http://127.0.0.1:8790",
  leaseToken: import.meta.env.VITE_LEASE_TOKEN || "",
  bridgeWsUrl: import.meta.env.VITE_BRIDGE_WS || "ws://127.0.0.1:8788/ws/events",
  bridgeToken: import.meta.env.VITE_BRIDGE_TOKEN || "",
  forceOffline: import.meta.env.VITE_FORCE_OFFLINE === "1",
  doorClientFallback: import.meta.env.VITE_DOOR_CLIENT_FALLBACK !== "0",
};

export type BridgeEvent =
  | { v: 1; t: "SCENE_ENTER"; player: string; ext: string; variant?: string; ts: number }
  | { v: 1; t: "CLIP_START"; player: string; clip: string; ts: number }
  | { v: 1; t: "DOOR_WRONG"; player: string; triesLeft: number; ts: number }
  | { v: 1; t: "END"; player: string; result: "WIN" | "ALARM" | "POLICE"; ts: number };

export { LOCAL_CLIPS } from "./clips";

export const EXT_CLIP: Record<string, string> = {
  "0": "intro",
  "101": "guard_clue1",
  "102": "archive_clue2",
  "103": "friend_clue3",
  "100": "door_prompt",
  "113": "ending3_police",
};
