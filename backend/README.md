# Deus Ex Machina Backend

后端提供开发期 AI 能力，目前主要负责封装 OpenAI-compatible LLM 调用，并通过 FastAPI 暴露一个相对通用的接口供前端原型使用。前端的章节拆分、工作流编排、结构化解析和编辑体验仍在前端项目内实现。

## 基本功能

- 从 `.env` 读取 LLM 配置：
  - `DEMB_BASE_URL`
  - `DEMB_API_KEY`
  - `DEMB_API_MODEL`
- `LLMClient` 封装 chat / prompt 调用。
- `GET /health` 健康检查。
- `POST /api/dev/llm` 开发期通用 LLM 调用接口：
  - 支持 `prompt + system_prompt`
  - 支持完整 `messages`
  - 支持 `temperature` 和 `max_tokens`

## 运行

```bash
cd backend
fastapi dev main.py
```

需要在 `backend/.env` 中配置：

```env
DEMB_BASE_URL=...
DEMB_API_KEY=...
DEMB_API_MODEL=...
```

## Third-party Dependencies

- `fastapi`：提供 HTTP API 和请求/响应模型校验。
- `openai`：调用 OpenAI-compatible Chat Completions API。项目通过自定义 `DEMB_BASE_URL` 支持兼容服务，不绑定单一供应商。
- `openapi`：开发期依赖，目前用于支持 OpenAPI 相关工具链。
- `python-dotenv`：从 `.env` 加载本地开发配置。
- `pydantic`：由 FastAPI 使用，用于请求体模型和校验。
- `uvicorn`：ASGI 服务运行时。

这些依赖提供基础 Web 服务、配置读取和模型访问能力；本项目的小说拆分、场景速览、逐章剧本生成提示词、工作流编排、schema 设计、编辑器和导入导出格式均为项目内原创实现。
