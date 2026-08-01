export interface AIModel {
  id: string;
  name: string;
  provider: string;
  context: string;
  badge?: string;
}

export const FREE_MODELS: AIModel[] = [
  { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', name: 'NVIDIA Nemotron 3 Ultra', provider: 'NVIDIA', context: '1.0M', badge: 'Recommended' },
  { id: 'google/gemma-4-31b-it:free', name: 'Google Gemma 4 31B', provider: 'Google', context: '262K' },
  { id: 'nvidia/nemotron-3-super-120b-a12b:free', name: 'NVIDIA Nemotron 3 Super', provider: 'NVIDIA', context: '262K' },
  { id: 'google/gemma-4-26b-a4b-it:free', name: 'Google Gemma 4 26B A4B', provider: 'Google', context: '262K' },
  { id: 'openai/gpt-oss-20b:free', name: 'OpenAI gpt-oss-20b', provider: 'OpenAI', context: '131K' },
  { id: 'nvidia/nemotron-3-nano-30b-a3b:free', name: 'NVIDIA Nemotron 3 Nano 30B', provider: 'NVIDIA', context: '256K' },
  { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', name: 'NVIDIA Nemotron 3 Nano Omni', provider: 'NVIDIA', context: '256K' },
  { id: 'nvidia/nemotron-nano-12b-v2-vl:free', name: 'NVIDIA Nemotron Nano 12B 2 VL', provider: 'NVIDIA', context: '128K' },
  { id: 'nvidia/nemotron-nano-9b-v2:free', name: 'NVIDIA Nemotron Nano 9B V2', provider: 'NVIDIA', context: '128K' },
  { id: 'google/lyria-3-pro-preview', name: 'Google Lyria 3 Pro Preview', provider: 'Google', context: '1.0M' },
  { id: 'google/lyria-3-clip-preview', name: 'Google Lyria 3 Clip Preview', provider: 'Google', context: '1.0M' },
  { id: 'inclusionai/ling-3.0-flash:free', name: 'Ling 3.0 Flash', provider: 'InclusionAI', context: '262K' },
  { id: 'poolside/laguna-s-2.1:free', name: 'Poolside Laguna S 2.1', provider: 'Poolside', context: '262K' },
  { id: 'poolside/laguna-xs-2.1:free', name: 'Poolside Laguna XS 2.1', provider: 'Poolside', context: '262K' },
  { id: 'cohere/north-mini-code:free', name: 'Cohere North Mini Code', provider: 'Cohere', context: '256K' },
  { id: 'openrouter/free', name: 'Free Models Router', provider: 'OpenRouter', context: '200K' },
  { id: 'nvidia/nemotron-3.5-content-safety:free', name: 'NVIDIA Nemotron 3.5 Safety', provider: 'NVIDIA', context: '128K' },
];

export const DEFAULT_MODEL_ID = FREE_MODELS[0].id;
