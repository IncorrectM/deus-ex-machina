export type ScriptDocument = {
  script: ScreenplayScript;
};

export type ScreenplayScript = {
  metadata: ScriptMetadata;
  characters: ScriptCharacter[];
  scenes: ScriptScene[];
  adaptation_notes?: string[];
};

export type ScriptMetadata = {
  title: string;
  source_title?: string;
  source_chapters: number[];
  language: string;
  version: string;
  genre?: string[];
  logline?: string;
};

export type CharacterRole =
  | "protagonist"
  | "antagonist"
  | "supporting"
  | "minor"
  | "unknown";

export type ScriptCharacter = {
  id: string;
  name: string;
  role?: CharacterRole;
  description?: string;
  first_appearance?: string;
};

export type ScriptScene = {
  id: string;
  title?: string;
  source_chapters: number[];
  heading: SceneHeading;
  summary?: string;
  characters_present: string[];
  action: string[];
  dialogue?: SceneDialogue[];
  transition?: SceneTransition;
};

export type SceneHeading = {
  location: string;
  time: string;
  interior_exterior?: "INT" | "EXT" | "INT/EXT" | "UNKNOWN";
};

export type SceneDialogue = {
  character: string;
  character_id?: string;
  line: string;
  emotion?: string;
  parenthetical?: string;
};

export type SceneTransition =
  | "CUT TO"
  | "FADE IN"
  | "FADE OUT"
  | "DISSOLVE TO"
  | "MATCH CUT"
  | "SMASH CUT"
  | "CUT TO BLACK"
  | "NONE";
