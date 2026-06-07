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
    aliases: z
      .array(
        z
          .object({
            id: z
              .string()
              .regex(/^C[0-9]{3}$/)
              .describe("Original character ID before merging."),
            name: z.string().min(1).describe("Alias name before merging."),
          })
          .strict(),
      )
      .optional()
      .describe("Merged character aliases."),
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

export const ChapterSourceRangeSchema = z
  .object({
    sourceStartOffset: z.number().int().min(0),
    sourceEndOffset: z.number().int().min(0),
    contentStartOffset: z.number().int().min(0),
    contentEndOffset: z.number().int().min(0),
  })
  .strict()
  .describe("Original source text offsets for a chapter.");

export const ChapterSummarySchema = z
  .object({
    chapterId: z.string().min(1),
    chapterIndex: z.number().int().min(1),
    chapterTitle: z.string().min(1),
    sourceRange: ChapterSourceRangeSchema,
    summary: z.string().min(1),
    facts: z.array(z.string().min(1)).default([]),
    inferences: z.array(z.string().min(1)).default([]),
    uncertainties: z.array(z.string().min(1)).default([]),
    genres: z
      .array(z.string().min(1))
      .default([])
      .describe("Genre tags inferred from this chapter."),
    keyEvents: z.array(z.string().min(1)).default([]),
    characters: z
      .array(
        z
          .object({
            name: z.string().min(1),
            roleInChapter: z.string().min(1),
            stateChange: z.string().optional(),
          })
          .strict(),
      )
      .default([]),
    locations: z.array(z.string().min(1)).default([]),
    props: z
      .array(
        z
          .object({
            name: z.string().min(1),
            description: z.string().optional(),
            owner: z.string().optional(),
            status: z.string().optional(),
          })
          .strict(),
      )
      .default([]),
    foreshadowing: z
      .array(
        z
          .object({
            clue: z.string().min(1),
            relatedCharacters: z.array(z.string().min(1)).optional(),
            status: z.enum(["new", "continued", "resolved"]),
          })
          .strict(),
      )
      .default([]),
    conflicts: z.array(z.string().min(1)).default([]),
    endingState: z
      .object({
        characterStates: z.array(z.string().min(1)).default([]),
        unresolvedQuestions: z.array(z.string().min(1)).default([]),
        nextHooks: z.array(z.string().min(1)).default([]),
      })
      .strict(),
  })
  .strict()
  .describe("Structured summary for one source chapter.");

export const GlobalMemoryPatchSchema = z
  .object({
    mainPlotUpdates: z
      .object({
        currentGoal: z.string().optional(),
        currentConflict: z.string().optional(),
        knownTruths: z.array(z.string().min(1)).optional(),
        openQuestions: z.array(z.string().min(1)).optional(),
      })
      .strict()
      .optional(),
    characterUpdates: z
      .array(
        z
          .object({
            name: z.string().min(1),
            aliases: z.array(z.string().min(1)).optional(),
            currentStatus: z.string().optional(),
            relationshipUpdates: z
              .array(
                z
                  .object({
                    target: z.string().min(1),
                    relation: z.string().min(1),
                    status: z.string().optional(),
                  })
                  .strict(),
              )
              .optional(),
            newImportantHistory: z.array(z.string().min(1)).optional(),
          })
          .strict(),
      )
      .default([]),
    locationUpdates: z
      .array(
        z
          .object({
            name: z.string().min(1),
            description: z.string().optional(),
            importance: z.string().optional(),
            relatedEvents: z.array(z.string().min(1)).optional(),
          })
          .strict(),
      )
      .default([]),
    propUpdates: z
      .array(
        z
          .object({
            name: z.string().min(1),
            description: z.string().optional(),
            owner: z.string().optional(),
            currentLocation: z.string().optional(),
            status: z.string().optional(),
          })
          .strict(),
      )
      .default([]),
    foreshadowingUpdates: z
      .array(
        z
          .object({
            id: z.string().optional(),
            clue: z.string().min(1),
            status: z.enum(["open", "resolved", "dropped"]),
            introducedInChapter: z.number().int().min(1).optional(),
            resolvedInChapter: z.number().int().min(1).optional(),
            note: z.string().optional(),
          })
          .strict(),
      )
      .default([]),
    timelineEvents: z
      .array(
        z
          .object({
            chapterIndex: z.number().int().min(1),
            event: z.string().min(1),
          })
          .strict(),
      )
      .default([]),
  })
  .strict()
  .describe("Patch for updating global story memory.");

export const ArcMemoryPatchSchema = z
  .object({
    arcId: z.string().optional(),
    title: z.string().optional(),
    startChapter: z.number().int().min(1).optional(),
    endChapter: z.number().int().min(1).optional(),
    summaryPatch: z.string().optional(),
    mainCharacters: z.array(z.string().min(1)).optional(),
    mainConflict: z.string().optional(),
    importantEvents: z.array(z.string().min(1)).optional(),
    unresolvedHooks: z.array(z.string().min(1)).optional(),
  })
  .strict()
  .describe("Patch for updating one story arc.");

export const ChapterMemoryBundleSchema = z
  .object({
    chapterIndex: z.number().int().min(1),
    chapterTitle: z.string().min(1),
    chapterSummary: ChapterSummarySchema,
    globalMemoryPatch: GlobalMemoryPatchSchema,
    arcMemoryPatches: z.array(ArcMemoryPatchSchema).default([]),
  })
  .strict()
  .describe("Generated memory bundle for one chapter.");

export const ChapterScriptPatchSchema = z
  .object({
    chapterIndex: z.number().int().min(1),
    chapterTitle: z.string().min(1),
    localCharacters: z
      .array(
        z
          .object({
            localId: z.string().min(1),
            name: z.string().min(1),
            role: CharacterRoleSchema.optional().describe(
              "Narrative role of the character in this chapter.",
            ),
            aliases: z.array(z.string().min(1)).optional(),
            description: z.string().optional(),
          })
          .strict(),
      )
      .default([]),
    localLocations: z
      .array(
        z
          .object({
            localId: z.string().min(1),
            name: z.string().min(1),
            description: z.string().optional(),
          })
          .strict(),
      )
      .default([]),
    scenes: z
      .array(
        z
          .object({
            localId: z.string().min(1),
            title: z.string().min(1),
            summary: z
              .string()
              .min(1)
              .optional()
              .describe("Brief summary of this local scene."),
            interiorExterior: InteriorExteriorSchema.optional().describe(
              "Whether the scene is interior or exterior.",
            ),
            location: z.string().optional(),
            time: z.string().optional(),
            charactersPresent: z.array(z.string().min(1)).default([]),
            action: z.array(z.string().min(1)).min(1),
            dialogue: z
              .array(
                z
                  .object({
                    character: z.string().min(1),
                    line: z.string().min(1),
                  })
                  .strict(),
              )
              .default([]),
            timeline: z
              .array(
                z.discriminatedUnion("type", [
                  z
                    .object({
                      type: z.literal("action"),
                      text: z.string().min(1),
                    })
                    .strict(),
                  z
                    .object({
                      type: z.literal("dialogue"),
                      character: z.string().min(1),
                      line: z.string().min(1),
                    })
                    .strict(),
                ]),
              )
              .min(1),
          })
          .strict(),
      )
      .min(1),
    continuityNotes: z.array(z.string().min(1)).default([]),
    unresolvedQuestions: z.array(z.string().min(1)).default([]),
  })
  .strict()
  .describe("One chapter's local screenplay patch.");

export const ChapterScriptGenerationBundleSchema =
  ChapterMemoryBundleSchema.extend({
    chapterScriptPatch: ChapterScriptPatchSchema,
  })
    .strict()
    .describe("All generated patch data for one chapter.");

export const ScriptMergeIndexSchema = z
  .object({
    characterMap: z.record(z.string(), z.string()),
    locationMap: z.record(z.string(), z.string()),
    sceneMap: z.record(z.string(), z.string()),
    conflicts: z
      .array(
        z
          .object({
            type: z.enum(["character", "location", "scene"]),
            localKey: z.string().min(1),
            candidates: z.array(z.string().min(1)),
            reason: z.string().min(1),
          })
          .strict(),
      )
      .default([]),
  })
  .strict()
  .describe("Mapping from chapter-local screenplay ids to global screenplay ids.");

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
export type ChapterSummary = z.infer<typeof ChapterSummarySchema>;
export type GlobalMemoryPatch = z.infer<typeof GlobalMemoryPatchSchema>;
export type ArcMemoryPatch = z.infer<typeof ArcMemoryPatchSchema>;
export type ChapterMemoryBundle = z.infer<typeof ChapterMemoryBundleSchema>;
export type ChapterScriptPatch = z.infer<typeof ChapterScriptPatchSchema>;
export type ChapterScriptGenerationBundle = z.infer<
  typeof ChapterScriptGenerationBundleSchema
>;
export type ScriptMergeIndex = z.infer<typeof ScriptMergeIndexSchema>;
export type ScriptCharacter = z.infer<typeof ScriptCharacterSchema>;
export type ScriptMetadata = z.infer<typeof ScriptMetadataSchema>;
export type ScreenplayScript = z.infer<typeof ScreenplayScriptSchema>;
export type ScriptDocument = z.infer<typeof ScriptDocumentSchema>;

export function createScriptJsonSchema() {
  return z.toJSONSchema(ScriptDocumentSchema, {
    target: "draft-2020-12",
  });
}
