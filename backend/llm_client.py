from __future__ import annotations

import os
from collections.abc import Iterable
from pathlib import Path
from typing import Literal, TypedDict

from dotenv import load_dotenv
from openai import OpenAI


Role = Literal["system", "user", "assistant"]


class ChatMessage(TypedDict):
    role: Role
    content: str


class LLMConfigError(RuntimeError):
    pass


class LLMClient:
    """Small wrapper for OpenAI-compatible chat completion APIs."""

    def __init__(
        self,
        *,
        base_url: str | None = None,
        api_key: str | None = None,
        model: str | None = None,
    ) -> None:
        load_dotenv(Path(__file__).resolve().parent / ".env")

        self.base_url = base_url or os.getenv("DEMB_BASE_URL")
        self.api_key = api_key or os.getenv("DEMB_API_KEY")
        self.model = model or os.getenv("DEMB_API_MODEL")

        missing = [
            name
            for name, value in (
                ("DEMB_BASE_URL", self.base_url),
                ("DEMB_API_KEY", self.api_key),
                ("DEMB_API_MODEL", self.model),
            )
            if not value
        ]

        if missing:
            raise LLMConfigError(f"Missing LLM config: {', '.join(missing)}")

        self._client = OpenAI(base_url=self.base_url, api_key=self.api_key)

    def chat(
        self,
        messages: Iterable[ChatMessage],
        *,
        temperature: float = 0.2,
        max_tokens: int | None = None,
    ) -> str:
        response = self._client.chat.completions.create(
            model=self.model,
            messages=list(messages),
            temperature=temperature,
            max_tokens=max_tokens,
            extra_body={"thinking": {"type": "disabled"}},
        )

        return response.choices[0].message.content or ""

    def prompt(
        self,
        prompt: str,
        *,
        system_prompt: str | None = None,
        temperature: float = 0.2,
        max_tokens: int | None = None,
    ) -> str:
        messages: list[ChatMessage] = []

        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})

        messages.append({"role": "user", "content": prompt})

        return self.chat(
            messages,
            temperature=temperature,
            max_tokens=max_tokens,
        )
