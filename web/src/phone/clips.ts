import voiceManifest from "@/data/voice-manifest.json";
import { assetUrl } from "@/engine/assets";

const CLIP_IDS = [
  "intro", "guard_clue1", "archive_clue2", "friend_clue3", "friend_refuse",
  "door_prompt", "door_wrong", "door_wrong_2left", "door_wrong_1left", "door_hint",
  "ending1_escape", "ending2_alarm", "ending3_police", "invalid_line",
] as const;

const versions = voiceManifest.clips as Record<string, { sha256: string }>;

/** A new pack must not reuse the browser's cached draft voices. */
export const LOCAL_CLIPS: Record<string, string> = Object.fromEntries(
  CLIP_IDS.map((id) => {
    const version = versions[id]?.sha256.slice(0, 12);
    return [id, assetUrl(`/assets/audio/${id}.wav${version ? `?v=${version}` : ""}`)];
  }),
);
