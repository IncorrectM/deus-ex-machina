import type { ScriptDocument } from "~/types/script";

export const sampleScript: ScriptDocument = {
  script: {
    metadata: {
      title: "未命名改编剧本",
      source_title: "原始小说",
      source_chapters: [1, 2, 3],
      language: "zh-CN",
      version: "0.1",
      genre: ["剧情", "悬疑"],
      logline: "主角在关键事件中重新理解自己的目标，并被迫做出选择。",
    },
    characters: [
      {
        id: "C001",
        name: "主角",
        role: "protagonist",
        description: "故事的主要行动者。",
        first_appearance: "S001",
      },
      {
        id: "C002",
        name: "对手",
        role: "antagonist",
        description: "推动冲突升级的人物。",
        first_appearance: "S002",
      },
    ],
    scenes: [
      {
        id: "S001",
        title: "开场",
        source_chapters: [1],
        heading: {
          location: "主要地点",
          time: "清晨",
          interior_exterior: "INT",
        },
        summary: "建立人物处境和核心问题。",
        characters_present: ["C001"],
        action: ["主角进入场景。", "环境细节揭示当前压力。"],
        dialogue: [
          {
            character: "主角",
            character_id: "C001",
            line: "这里应该发生点什么。",
            emotion: "克制",
          },
        ],
        transition: "CUT TO",
      },
      {
        id: "S002",
        title: "冲突出现",
        source_chapters: [2],
        heading: {
          location: "第二地点",
          time: "夜",
          interior_exterior: "EXT",
        },
        summary: "对手出现，改变主角的计划。",
        characters_present: ["C001", "C002"],
        action: ["对手拦住主角。", "双方目标发生正面冲突。"],
        dialogue: [],
        transition: "NONE",
      },
    ],
    adaptation_notes: ["保留主线冲突。", "压缩支线人物。"],
  },
};

export function getCharacterName(characterId: string) {
  return (
    sampleScript.script.characters.find((character) => character.id === characterId)
      ?.name ?? characterId
  );
}
