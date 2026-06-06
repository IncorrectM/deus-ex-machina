import type { CharacterRole } from "~/types/script";

const CHARACTER_ROLE_LABELS: Record<CharacterRole, string> = {
  protagonist: "主角",
  antagonist: "反派",
  supporting: "重要配角",
  minor: "小角色",
  unknown: "未知",
};

export function formatCharacterRole(role: CharacterRole | undefined) {
  return CHARACTER_ROLE_LABELS[role ?? "unknown"];
}
