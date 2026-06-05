import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("upload", "routes/upload.tsx"),
  route("paste", "routes/paste.tsx"),
  route("workspace", "routes/workspace.tsx", [
    route("metadata", "routes/workspace/metadata.tsx"),
    route("settings", "routes/workspace/settings.tsx"),
    route("export", "routes/workspace/export.tsx"),
    route("chapters/:chapterId", "routes/workspace/chapter.tsx"),
    route("characters/:characterId", "routes/workspace/character.tsx"),
    route("scenes/:sceneId", "routes/workspace/scene.tsx"),
  ]),
] satisfies RouteConfig;
