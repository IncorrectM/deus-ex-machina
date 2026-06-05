from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException
from openai import OpenAIError
from pydantic import BaseModel, Field, model_validator

from llm_client import LLMClient, LLMConfigError


app = FastAPI(title="Deus Ex Machina Backend")


class ChatMessageRequest(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(min_length=1)


class DevLLMRequest(BaseModel):
    prompt: str | None = Field(default=None, min_length=1)
    system_prompt: str | None = Field(default=None, min_length=1)
    messages: list[ChatMessageRequest] | None = None
    temperature: float = Field(default=0.2, ge=0, le=2)
    max_tokens: int | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_prompt_or_messages(self) -> "DevLLMRequest":
        if self.prompt is None and not self.messages:
            raise ValueError("Either prompt or messages is required.")

        return self


class DevLLMResponse(BaseModel):
    model: str
    content: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/dev/llm", response_model=DevLLMResponse)
def call_dev_llm(request: DevLLMRequest) -> DevLLMResponse:
    try:
        client = LLMClient()
    except LLMConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error

    try:
        if request.messages:
            content = client.chat(
                [message.model_dump() for message in request.messages],
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            )
        else:
            content = client.prompt(
                request.prompt or "",
                system_prompt=request.system_prompt,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            )
    except OpenAIError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    return DevLLMResponse(model=client.model or "", content=content)


def main() -> None:
    print("Run with: fastapi dev main.py")


if __name__ == "__main__":
    main()
