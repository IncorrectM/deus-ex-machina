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

export function formatChapterRanges(chapterIndexes: number[]) {
  const sortedIndexes = [...new Set(chapterIndexes)].sort(
    (first, second) => first - second,
  );
  const ranges: string[] = [];
  let rangeStart: number | null = null;
  let previousIndex: number | null = null;

  for (const chapterIndex of sortedIndexes) {
    if (rangeStart === null || previousIndex === null) {
      rangeStart = chapterIndex;
      previousIndex = chapterIndex;
      continue;
    }

    if (chapterIndex === previousIndex + 1) {
      previousIndex = chapterIndex;
      continue;
    }

    ranges.push(formatChapterRange(rangeStart, previousIndex));
    rangeStart = chapterIndex;
    previousIndex = chapterIndex;
  }

  if (rangeStart !== null && previousIndex !== null) {
    ranges.push(formatChapterRange(rangeStart, previousIndex));
  }

  return ranges.length > 0 ? ranges.join("、") : "-";
}

function formatChapterRange(start: number, end: number) {
  return start === end ? `第 ${start} 章` : `第 ${start}-${end} 章`;
}
