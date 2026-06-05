# Deus Ex Machina Frontend

前端基于 React Router 和 shadcn/ui 开发，负责小说导入、章节工作区、AI 工作流编排、剧本结构查看和剧本格式预览。

## 基本功能

- 首页入口：上传文本文件或粘贴小说正文。
- 小说章节拆分，并存入浏览器 session storage。
- 章节工作区：
  - 章节导航
  - 章节内容查看
  - 修改章节标题
  - 合并章节
  - 手动拆分章节
- 后台生成章节“场景速览”，支持并发任务。
- 点击生成初始剧本结构。
- 生成后查看：
  - 元信息
  - 角色列表
  - 场景列表
  - 单场景详情
  - 场景 timeline 的剧本格式弹窗
  - 整本剧本的剧本格式弹窗

## 运行

```bash
cd frontend
pnpm run dev
```

如果前后端分端口运行，可设置：

```env
VITE_DEMB_BACKEND_URL=http://localhost:8000
```

## Third-party Dependencies

- `react` / `react-dom`：构建交互 UI。
- `react-router` / `@react-router/dev`：路由和应用构建。
- `tailwindcss` / `@tailwindcss/vite`：样式系统。
- `shadcn` / `radix-ui`：提供可组合的 UI 组件基础。`app/components/ui` 中组件通过 shadcn CLI 导入。
- `lucide-react`：图标。
- `zod`：定义前端脚本结构 schema，并动态产出 JSON Schema 给 LLM prompt 使用。
- `clsx` / `tailwind-merge` / `class-variance-authority`：样式组合工具。

这些库提供 UI、路由、样式和 schema 基础能力；本项目的章节工作区、章节调整流程、后台场景速览、剧本结构生成 prompt、timeline 表示和剧本预览体验均为项目内原创实现。
