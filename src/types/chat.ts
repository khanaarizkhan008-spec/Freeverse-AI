export type Role = 'user' | 'assistant' | 'system';

export type Provider =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'meta'
  | 'mistral'
  | 'groq'
  | 'deepseek'
  | 'cohere'
  | 'xai'
  | 'openrouter';

export interface Message {
  id: string;
  conversation_id: string;
  role: Role;
  content: string;
  created_at: number;
  provider?: Provider;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  messages?: Message[];
}

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface StreamChunk {
  id?: string;
  object?: string;
  choices?: Array<{
    delta?: {
      content?: string;
      role?: string;
    };
    finish_reason?: string | null;
  }>;
}
