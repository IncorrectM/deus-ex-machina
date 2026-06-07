import YAML from "yaml";

import type {
  ScriptDocument,
  SceneTimelineItem,
} from "~/types/script";

export function downloadJsonFile(filename: string, value: unknown) {
  downloadTextFile(filename, JSON.stringify(value, null, 2), "application/json");
}

export function downloadYamlFile(filename: string, value: unknown) {
  downloadTextFile(
    filename,
    YAML.stringify(value),
    "application/yaml;charset=utf-8",
  );
}

export function downloadTextFile(
  filename: string,
  content: string,
  type = "text/plain;charset=utf-8",
) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function formatScriptAsText(scriptDocument: ScriptDocument) {
  const { metadata, scenes } = scriptDocument.script;
  const lines: string[] = [
    metadata.title.toUpperCase(),
    "",
    metadata.source_title ? `改编自《${metadata.source_title}》` : "",
    "",
    "",
  ];

  for (const scene of scenes) {
    lines.push(
      `${scene.heading.interior_exterior ?? "UNKNOWN"}. ${
        scene.heading.location
      } - ${scene.heading.time}`.toUpperCase(),
    );

    if (scene.title) {
      lines.push(`# ${scene.title}`);
    }

    lines.push("", ...formatTimelineItems(scene.timeline));

    if (scene.transition && scene.transition !== "NONE") {
      lines.push("", scene.transition);
    }

    lines.push("", "");
  }

  return lines.filter((line, index) => line || lines[index - 1]).join("\n");
}

export function buildExportBaseName(scriptDocument: ScriptDocument) {
  return sanitizeFilename(scriptDocument.script.metadata.title || "script");
}

function formatTimelineItems(items: SceneTimelineItem[]) {
  const lines: string[] = [];

  for (const item of items) {
    if (item.type === "action") {
      lines.push(item.text, "");
      continue;
    }

    lines.push(item.character.toUpperCase());

    if (item.parenthetical) {
      lines.push(`(${item.parenthetical})`);
    }

    lines.push(item.line, "");
  }

  return lines;
}

function sanitizeFilename(value: string) {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 80);
}
