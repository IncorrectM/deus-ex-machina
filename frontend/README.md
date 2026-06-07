# Deus Ex Machina Frontend

前端基于 React Router 和 shadcn/ui 开发，负责小说导入、章节工作区、AI 工作流编排、剧本结构查看、剧本编辑和导出。

## 基本功能

- 首页入口：上传文本文件、粘贴小说正文，或导入工作区 JSON。
- 小说章节逐行拆分，并存入浏览器 IndexedDB，支持较大的小说文本。
- 章节工作区：
  - 章节导航
  - 章节内容查看
  - 修改章节标题
  - 修改章节正文
  - 删除章节
  - 合并章节
  - 手动拆分章节
- 手动生成章节“场景速览”。
- 选择章节生成初始剧本结构，支持已生成章节覆盖、新章节合并。
- 生成后查看：
  - 元信息
  - 角色列表
  - 按章节或平铺显示的场景列表
  - 单场景详情
  - 场景 timeline 的剧本格式编辑弹窗
  - 整本剧本的按章节编辑弹窗
- 导出：
  - 完整工作区 JSON，用于后续导入继续编辑
  - ScriptDocument YAML
  - 剧本文本 TXT

## 运行

```bash
cd frontend
pnpm run dev
```

如果前后端分端口运行，可设置：

```env
VITE_DEMB_BACKEND_URL=http://localhost:8000
VITE_DEMB_AI_RETRY_COUNT=3
```

## Third-party Dependencies

- `react` / `react-dom`：构建交互 UI。
- `react-router` / `@react-router/dev`：路由和应用构建。
- `tailwindcss` / `@tailwindcss/vite`：样式系统。
- `shadcn` / `radix-ui`：提供可组合的 UI 组件基础。`app/components/ui` 中组件通过 shadcn CLI 导入。
- `lucide-react`：图标。
- `zod`：定义前端脚本结构 schema，并动态产出 JSON Schema 给 LLM prompt 使用。
- `idb`：封装 IndexedDB，用于保存较大的章节正文、场景速览、剧本和工作区缓存。
- `yaml`：将 ScriptDocument 导出为 YAML。
- `clsx` / `tailwind-merge` / `class-variance-authority`：样式组合工具。
- `@fontsource-variable/inter`：字体资源。

这些库提供 UI、路由、样式、存储、YAML 序列化和 schema 基础能力；本项目的章节工作区、章节调整流程、场景速览、逐章剧本生成 prompt、timeline 表示、按章节合并、WYSIWYG 剧本编辑和工作区导入导出体验均为项目内原创实现。
