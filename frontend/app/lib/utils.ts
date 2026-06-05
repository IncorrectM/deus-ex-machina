import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function purifyJsonFromAIResponse(input: string) {
  // 移除 Markdown 代码块标记
  const codeBlockPattern = /```json\s*([\s\S]*?)\s*```/g;
  const purified = input.replace(codeBlockPattern, (_, jsonContent) => {
    return jsonContent.trim();
  });

  return purified.trim();
}