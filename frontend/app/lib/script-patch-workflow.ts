import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import type {
  ChapterScriptGenerationBundle,
  ChapterScriptPatch,
  ScriptCharacter,
  ScriptDocument,
  ScriptMergeIndex,
  ScriptScene,
  SceneDialogue,
  SceneTimelineItem,
} from "~/types/script";

export function mergeChapterScriptPatchesToDocument({
  bundles,
  chapters,
}: {
  bundles: ChapterScriptGenerationBundle[];
  chapters: NovelChapter[];
}): { scriptDocument: ScriptDocument; mergeIndex: ScriptMergeIndex } {
  const characterByName = new Map<string, ScriptCharacter>();
  const characterMap: Record<string, string> = {};
  const locationMap: Record<string, string> = {};
  const sceneMap: Record<string, string> = {};
  const scenes: ScriptScene[] = [];
  let nextCharacterNumber = 1;
  let nextSceneNumber = 1;

  for (const bundle of bundles) {
    const patch = bundle.chapterScriptPatch;

    for (const localCharacter of patch.localCharacters) {
      const normalizedName = normalizeName(localCharacter.name);
      let character = characterByName.get(normalizedName);

      if (!character) {
        character = {
          id: formatCharacterId(nextCharacterNumber),
          name: localCharacter.name,
          description: localCharacter.description,
          role: localCharacter.role ?? "unknown",
        };
        nextCharacterNumber += 1;
        characterByName.set(normalizedName, character);
      } else if (character.role === "unknown" && localCharacter.role) {
        character.role = localCharacter.role;
      }

      characterMap[getLocalKey(patch, localCharacter.localId)] = character.id;
    }

    for (const localLocation of patch.localLocations) {
      locationMap[getLocalKey(patch, localLocation.localId)] =
        localLocation.name;
    }

    for (const localScene of patch.scenes) {
      const sceneId = formatSceneId(nextSceneNumber);
      nextSceneNumber += 1;
      sceneMap[getLocalKey(patch, localScene.localId)] = sceneId;

      const headingLocation =
        findLocationName(patch, localScene.location) ??
        localScene.location ??
        "未明确地点";
      const charactersPresent = localScene.charactersPresent
        .map((characterRef) =>
          resolveCharacterId(patch, characterRef, characterMap),
        )
        .filter((characterId): characterId is string => Boolean(characterId));
      const dialogue = localScene.dialogue.map((item) =>
        buildDialogue(patch, item, characterMap),
      );

      scenes.push({
        id: sceneId,
        title: localScene.title,
        source_chapters: [patch.chapterIndex],
        heading: {
          interior_exterior: localScene.interiorExterior ?? "UNKNOWN",
          location: headingLocation,
          time: localScene.time ?? "未明确时间",
        },
        summary: buildSceneSummary(localScene),
        characters_present: unique(charactersPresent),
        action: localScene.action,
        dialogue,
        timeline: localScene.timeline.map((item) =>
          item.type === "action"
            ? item
            : buildTimelineDialogue(patch, item, characterMap),
        ),
        transition: "NONE",
      });
    }
  }

  const scriptDocument: ScriptDocument = {
    script: {
      metadata: {
        title: "初始版本剧本",
        source_chapters: chapters.map((chapter) => chapter.index),
        language: "zh-CN",
        version: "0.1",
        genre: buildGenreTags(bundles),
        logline: buildLogline(bundles),
      },
      characters: [...characterByName.values()],
      scenes,
      adaptation_notes: [
        "由逐章结构化剧本 Patch 合并生成。",
        "角色和场景 id 由本地合并流程确定性生成。",
      ],
    },
  };

  return {
    mergeIndex: {
      characterMap,
      locationMap,
      sceneMap,
      conflicts: [],
    },
    scriptDocument,
  };
}

function buildDialogue(
  patch: ChapterScriptPatch,
  item: { character: string; line: string },
  characterMap: Record<string, string>,
): SceneDialogue {
  return {
    character: resolveCharacterName(patch, item.character),
    character_id: resolveCharacterId(patch, item.character, characterMap),
    line: item.line,
  };
}

function buildTimelineDialogue(
  patch: ChapterScriptPatch,
  item: { type: "dialogue"; character: string; line: string },
  characterMap: Record<string, string>,
): SceneTimelineItem {
  return {
    type: "dialogue",
    character: resolveCharacterName(patch, item.character),
    character_id: resolveCharacterId(patch, item.character, characterMap),
    line: item.line,
  };
}

function resolveCharacterId(
  patch: ChapterScriptPatch,
  characterRef: string,
  characterMap: Record<string, string>,
) {
  const directId = characterMap[getLocalKey(patch, characterRef)];

  if (directId) {
    return directId;
  }

  const localCharacter = patch.localCharacters.find(
    (character) =>
      normalizeName(character.name) === normalizeName(characterRef) ||
      character.aliases?.some(
        (alias) => normalizeName(alias) === normalizeName(characterRef),
      ),
  );

  return localCharacter
    ? characterMap[getLocalKey(patch, localCharacter.localId)]
    : undefined;
}

function resolveCharacterName(patch: ChapterScriptPatch, characterRef: string) {
  const localCharacter = patch.localCharacters.find(
    (character) =>
      character.localId === characterRef ||
      normalizeName(character.name) === normalizeName(characterRef),
  );

  return localCharacter?.name ?? characterRef;
}

function findLocationName(patch: ChapterScriptPatch, locationRef?: string) {
  if (!locationRef) {
    return undefined;
  }

  const localLocation = patch.localLocations.find(
    (location) =>
      location.localId === locationRef ||
      normalizeName(location.name) === normalizeName(locationRef),
  );

  return localLocation?.name;
}

function buildLogline(bundles: ChapterScriptGenerationBundle[]) {
  return bundles
    .slice(0, 3)
    .map((bundle) => bundle.chapterSummary.summary)
    .join(" ");
}

function buildGenreTags(bundles: ChapterScriptGenerationBundle[]) {
  const genreCount = new Map<string, number>();

  for (const bundle of bundles) {
    for (const genre of bundle.chapterSummary.genres) {
      const normalizedGenre = genre.trim();

      if (!normalizedGenre) {
        continue;
      }

      genreCount.set(normalizedGenre, (genreCount.get(normalizedGenre) ?? 0) + 1);
    }
  }

  const genres = [...genreCount.entries()]
    .sort((first, second) => second[1] - first[1])
    .map(([genre]) => genre)
    .slice(0, 5);

  return genres.length > 0 ? genres : undefined;
}

function buildSceneSummary(scene: ChapterScriptPatch["scenes"][number]) {
  if (scene.summary) {
    return scene.summary;
  }

  const firstTimelineAction = scene.timeline.find(
    (item) => item.type === "action",
  );
  const sourceText =
    firstTimelineAction?.type === "action"
      ? firstTimelineAction.text
      : scene.action[0] ?? scene.title;

  return truncateText(sourceText, 120);
}

function truncateText(value: string, maxLength: number) {
  return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
}

function formatCharacterId(value: number) {
  return `C${String(value).padStart(3, "0")}`;
}

function formatSceneId(value: number) {
  return `S${String(value).padStart(3, "0")}`;
}

function getLocalKey(patch: ChapterScriptPatch, localId: string) {
  return `${patch.chapterIndex}:${localId}`;
}

function normalizeName(value: string) {
  return value.trim().toLocaleLowerCase();
}

function unique<T>(items: T[]) {
  return [...new Set(items)];
}
