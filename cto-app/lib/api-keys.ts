import { getProvider, ModelId, MODEL_CONFIGS, Provider } from '@/lib/types';

function isPlaceholderKey(key?: string): boolean {
  if (!key) return true;
  const normalized = key.trim().toLowerCase();
  return (
    normalized === '' ||
    normalized === 'your_api_key_here' ||
    normalized.includes('your_api_key') ||
    normalized.startsWith('sk-your') ||
    normalized === 'xxx'
  );
}

export function isProviderConfigured(provider: Provider): boolean {
  switch (provider) {
    case 'anthropic':
      return !isPlaceholderKey(process.env.ANTHROPIC_API_KEY);
    case 'openai':
      return !isPlaceholderKey(process.env.OPENAI_API_KEY);
    case 'gemini':
      return !isPlaceholderKey(process.env.GEMINI_API_KEY);
    case 'groq':
      return !isPlaceholderKey(process.env.GROQ_API_KEY);
    default:
      return false;
  }
}

export function isModelConfigured(model: string): boolean {
  if (!(model in MODEL_CONFIGS)) return false;
  const provider = getProvider(model);
  if (provider === 'open-source') return false;
  return isProviderConfigured(provider);
}

/** Models with working API keys, in preferred default order. */
export function getConfiguredDefaultModels(): ModelId[] {
  const priority: ModelId[] = [
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gpt-4o-mini',
    'gpt-4o',
    'qwen2.5-coder-32b-instruct',
    'qwen-qwq-32b',
    'claude-haiku-4-5-20251001',
    'claude-sonnet-4-6',
    'claude-opus-4-7',
    'o3',
    'gemini-2.5-flash-preview-05-20',
  ];
  return priority.filter(isModelConfigured);
}

export function pickDefaultModel(allowedModels: string[]): ModelId {
  const configured = getConfiguredDefaultModels();
  const allowed = new Set(allowedModels);
  const match = configured.find((id) => allowed.has(id));
  if (match) return match;
  const fallback = allowedModels.find((id) => isModelConfigured(id));
  return (fallback as ModelId) ?? 'gemini-2.0-flash';
}

export function providerConfigError(provider: Provider): string {
  switch (provider) {
    case 'anthropic':
      return 'Anthropic API key is missing or invalid. Set ANTHROPIC_API_KEY in .env.local.';
    case 'openai':
      return 'OpenAI API key is missing or invalid. Set OPENAI_API_KEY in .env.local.';
    case 'gemini':
      return 'Gemini API key is missing or invalid. Set GEMINI_API_KEY in .env.local.';
    case 'groq':
      return 'Groq API key is missing or invalid. Set GROQ_API_KEY in .env.local.';
    default:
      return 'This model is not connected to a runtime provider.';
  }
}
