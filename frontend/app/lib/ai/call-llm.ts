type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type CallLLMOptions = {
  endpoint?: string;
  prompt?: string;
  systemPrompt?: string;
  messages?: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
};

type CallLLMResponse = {
  model: string;
  content: string;
};

type ErrorResponse = {
  detail?: unknown;
};

const DEFAULT_LLM_PATH = "/api/dev/llm";

export async function callLLM({
  endpoint = getDefaultLLMEndpoint(),
  prompt,
  systemPrompt,
  messages,
  temperature = 0.2,
  maxTokens,
  signal,
}: CallLLMOptions): Promise<CallLLMResponse> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      system_prompt: systemPrompt,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as CallLLMResponse;
}

function getDefaultLLMEndpoint() {
  const backendUrl = import.meta.env.VITE_DEMB_BACKEND_URL;

  if (!backendUrl) {
    return DEFAULT_LLM_PATH;
  }

  return `${backendUrl.replace(/\/$/, "")}${DEFAULT_LLM_PATH}`;
}

async function readErrorMessage(response: Response) {
  try {
    const data = (await response.json()) as ErrorResponse;

    if (typeof data.detail === "string") {
      return data.detail;
    }

    return JSON.stringify(data.detail ?? data);
  } catch {
    return `LLM request failed with status ${response.status}`;
  }
}

export type { CallLLMOptions, CallLLMResponse, ChatMessage };
