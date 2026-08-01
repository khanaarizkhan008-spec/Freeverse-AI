import type { ChatMessage, StreamChunk } from '@/types/chat';
import { getSetting } from '@/lib/db';
import { DEFAULT_MODEL_ID } from '@/lib/models';

const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';

export function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error(
      'OPENROUTER_API_KEY is not set. Add it to your .env.local file.'
    );
  }
  return key;
}

function getSelectedModel(): string {
  try {
    const stored = getSetting('selected_model');
    return stored || process.env.OPENROUTER_MODEL || DEFAULT_MODEL_ID;
  } catch {
    return process.env.OPENROUTER_MODEL || DEFAULT_MODEL_ID;
  }
}

export async function streamChat(
  messages: ChatMessage[],
  signal?: AbortSignal
): Promise<ReadableStream<Uint8Array>> {
  const apiKey = getApiKey();
  const model = getSelectedModel();

  const response = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
      'X-Title': 'Khan AI',
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      max_tokens: 4096,
    }),
    signal,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error ${response.status}: ${error}`);
  }

  if (!response.body) {
    throw new Error('No response body from OpenRouter');
  }

  return response.body;
}

export function parseSSEChunk(line: string): string | null {
  if (!line.startsWith('data: ')) return null;
  const data = line.slice(6).trim();
  if (data === '[DONE]') return null;
  try {
    const parsed = JSON.parse(data) as StreamChunk;
    return parsed.choices?.[0]?.delta?.content ?? null;
  } catch {
    return null;
  }
}
