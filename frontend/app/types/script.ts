import { z } from "zod";

export const CharacterRoleSchema = z.enum([
  "protagonist",
  "antagonist",
  "supporting",
  "minor",
  "unknown",
]);

export const SceneTransitionSchema = z.enum([
  "CUT TO",
  "FADE IN",
  "FADE OUT",
  "DISSOLVE TO",
  "MATCH CUT",
  "SMASH CUT",
  "CUT TO BLACK",
  "NONE",
]);

export const InteriorExteriorSchema = z.enum([
  "INT",
  "EXT",
  "INT/EXT",
  "UNKNOWN",
]);

export const ScriptMetadataSchema = z
  .object({
    title: z.string().min(1).describe("Title of the adapted screenplay."),
    source_title: z
      .string()
      .min(1)
      .optional()
      .describe("Title of the original novel."),
    source_chapters: z
      .array(z.number().int().min(1))
      .min(1)
      .describe("Novel chapters used for this adaptation."),
    language: z.string().describe("Language code of the screenplay."),
    version: z.string().describe("Schema or screenplay version."),
    genre: z
      .array(z.string())
      .optional()
      .describe("Genre tags of the screenplay."),
    logline: z
      .string()
      .optional()
      .describe("One-sentence summary of the story."),
  })
  .strict()
  .describe("Basic information about the screenplay and the source novel.");

export const ScriptCharacterSchema = z
  .object({
    id: z
      .string()
      .regex(/^C[0-9]{3}$/)
      .describe("Unique character identifier."),
    name: z.string().min(1).describe("Character name."),
    role: CharacterRoleSchema.optional().describe(
      "Narrative role of the character.",
    ),
    description: z
      .string()
      .optional()
      .describe("Brief description of the character."),
    first_appearance: z
      .string()
      .regex(/^S[0-9]{3}$/)
      .optional()
      .describe("Scene ID where the character first appears."),
  })
  .strict()
  .describe("A character in the screenplay.");

export const SceneHeadingSchema = z
  .object({
    location: z.string().min(1).describe("Scene location."),
    time: z.string().min(1).describe("Scene time."),
    interior_exterior: InteriorExteriorSchema.optional().describe(
      "Whether the scene is interior or exterior.",
    ),
  })
  .strict()
  .describe("Scene heading information.");

export const SceneDialogueSchema = z
  .object({
    character: z.string().min(1).describe("Name of the speaking character."),
    character_id: z
      .string()
      .regex(/^C[0-9]{3}$/)
      .optional()
      .describe("ID of the speaking character."),
    line: z.string().min(1).describe("Dialogue text."),
    emotion: z.string().optional().describe("Emotion or tone of the line."),
    parenthetical: z
      .string()
      .optional()
      .describe("Short performance instruction."),
  })
  .strict()
  .describe("A single dialogue line.");

export const SceneTimelineActionSchema = z
  .object({
    type: z.literal("action"),
    text: z.string().min(1).describe("Visible or audible action text."),
  })
  .strict()
  .describe("An action beat in scene timeline.");

export const SceneTimelineDialogueSchema = SceneDialogueSchema.extend({
  type: z.literal("dialogue"),
})
  .strict()
  .describe("A dialogue line in scene timeline.");

export const SceneTimelineItemSchema = z
  .discriminatedUnion("type", [
    SceneTimelineActionSchema,
    SceneTimelineDialogueSchema,
  ])
  .describe("A scene timeline item preserving action/dialogue order.");

export const ScriptSceneSchema = z
  .object({
    id: z
      .string()
      .regex(/^S[0-9]{3}$/)
      .describe("Unique scene identifier."),
    title: z.string().optional().describe("Short title of the scene."),
    source_chapters: z
      .array(z.number().int().min(1))
      .min(1)
      .describe("Novel chapters used as the source of this scene."),
    heading: SceneHeadingSchema,
    summary: z.string().optional().describe("Brief summary of the scene."),
    characters_present: z
      .array(z.string().regex(/^C[0-9]{3}$/))
      .describe("Character IDs appearing in this scene."),
    action: z
      .array(z.string().min(1))
      .min(1)
      .describe("Visible or audible actions in the scene."),
    dialogue: z
      .array(SceneDialogueSchema)
      .optional()
      .describe("Dialogue lines in the scene."),
    timeline: z
      .array(SceneTimelineItemSchema)
      .min(1)
      .describe("Ordered timeline preserving action and dialogue sequence."),
    transition: SceneTransitionSchema.optional().describe(
      "Transition to the next scene.",
    ),
  })
  .strict()
  .describe("A single screenplay scene.");

export const ChapterSceneSummarySchema = z
  .object({
    title: z.string().min(1).describe("Short scene title."),
    summary: z
      .string()
      .min(1)
      .describe("Brief summary of what happens in the scene."),
    location: z.string().optional().describe("Likely scene location."),
    time: z.string().optional().describe("Likely scene time."),
    characters: z
      .array(z.string().min(1))
      .default([])
      .describe("Character names appearing in this scene."),
    key_events: z
      .array(z.string().min(1))
      .default([])
      .describe("Important events or beats in this scene."),
  })
  .strict()
  .describe("A lightweight scene summary extracted from a novel chapter.");

export const ChapterSceneSummaryListSchema = z
  .object({
    chapter_index: z.number().int().min(1).describe("Source chapter index."),
    chapter_title: z.string().min(1).describe("Source chapter title."),
    scenes: z
      .array(ChapterSceneSummarySchema)
      .min(1)
      .describe("Simplified scenes summarized from the chapter."),
  })
  .strict()
  .describe("Lightweight scene summaries for one source chapter.");

export const ScreenplayScriptSchema = z
  .object({
    metadata: ScriptMetadataSchema,
    characters: z
      .array(ScriptCharacterSchema)
      .min(1)
      .describe("List of characters appearing in the screenplay."),
    scenes: z
      .array(ScriptSceneSchema)
      .min(1)
      .describe("List of screenplay scenes."),
    adaptation_notes: z
      .array(z.string())
      .optional()
      .describe("Notes explaining important adaptation decisions."),
  })
  .strict()
  .describe("Root object of the adapted screenplay.");

export const ScriptDocumentSchema = z
  .object({
    script: ScreenplayScriptSchema,
  })
  .strict()
  .describe(
    "A basic schema for validating AI-generated screenplay drafts converted from novel chapters.",
  );

export type CharacterRole = z.infer<typeof CharacterRoleSchema>;
export type SceneTransition = z.infer<typeof SceneTransitionSchema>;
export type SceneHeading = z.infer<typeof SceneHeadingSchema>;
export type SceneDialogue = z.infer<typeof SceneDialogueSchema>;
export type SceneTimelineAction = z.infer<typeof SceneTimelineActionSchema>;
export type SceneTimelineDialogue = z.infer<typeof SceneTimelineDialogueSchema>;
export type SceneTimelineItem = z.infer<typeof SceneTimelineItemSchema>;
export type ScriptScene = z.infer<typeof ScriptSceneSchema>;
export type ChapterSceneSummary = z.infer<typeof ChapterSceneSummarySchema>;
export type ChapterSceneSummaryList = z.infer<
  typeof ChapterSceneSummaryListSchema
>;
export type ScriptCharacter = z.infer<typeof ScriptCharacterSchema>;
export type ScriptMetadata = z.infer<typeof ScriptMetadataSchema>;
export type ScreenplayScript = z.infer<typeof ScreenplayScriptSchema>;
export type ScriptDocument = z.infer<typeof ScriptDocumentSchema>;

export function createScriptJsonSchema() {
  return z.toJSONSchema(ScriptDocumentSchema, {
    target: "draft-2020-12",
  });
}
