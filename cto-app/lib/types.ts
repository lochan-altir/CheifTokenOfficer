export interface PromptLog {
  prompt: string;
  response: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  timestamp: string;
}

export interface TaskLog {
  taskId: string;
  prompts: PromptLog[];
  finalCode: string;
  totalTokens: number;
  totalCost: number;
  timeSpent: number; // seconds
}

export interface Task {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  starterCode: string;
  language: string;
}

export interface Session {
  id: string;           // 6-char uppercase code e.g. "A3X9K2"
  hrName: string;
  companyName: string;
  candidateName?: string;
  allowedModels: string[];
  tasks: Task[];
  candidateLogs: TaskLog[];
  candidateLiveState?: Record<string, {
    code: string;
    language: string;
    promptCount: number;
    timeSpent: number;
    lastUpdatedAt: string;
  }>;
  status: 'waiting' | 'active' | 'submitted';
  createdAt: string;
  startedAt?: string;
  submittedAt?: string;
}

export function sessionKey(code: string): string {
  return `cto_session_${code.toUpperCase()}`;
}

export function generateSessionCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export interface AIAnalysis {
  overall_score: number;
  model_judgment_score: number;
  prompt_quality_score: number;
  token_efficiency_score: number;
  iteration_score: number;
  biggest_green_flag: string;
  biggest_red_flag: string;
  per_task_feedback: string[];
  hire_recommendation: 'Strong Hire' | 'Hire' | 'Maybe' | 'No Hire';
  summary: string;
}

export interface ModelConfig {
  label: string;
  description: string;
  provider: 'anthropic' | 'openai' | 'gemini' | 'groq' | 'open-source';
  color: string;
  tag: string;
  inputCostPerMillion?: number;
  outputCostPerMillion?: number;
}

export const MODEL_CONFIGS = {
  // ── Anthropic ──────────────────────────────────────────────
  'claude-haiku-4-5-20251001': {
    label: 'Claude Haiku 4.5',
    description: 'Quick responses for straightforward tasks',
    provider: 'anthropic' as const,
    inputCostPerMillion: 0.25,
    outputCostPerMillion: 1.25,
    color: '#00ff88',
    tag: 'Fast',
  },
  'claude-sonnet-4-6': {
    label: 'Claude Sonnet 4.6',
    description: 'Strong balance of quality and speed',
    provider: 'anthropic' as const,
    inputCostPerMillion: 3,
    outputCostPerMillion: 15,
    color: '#00d4ff',
    tag: 'Balanced',
  },
  'claude-opus-4-7': {
    label: 'Claude Opus 4.7',
    description: 'Top capability model for complex reasoning',
    provider: 'anthropic' as const,
    inputCostPerMillion: 15,
    outputCostPerMillion: 75,
    color: '#ff6b35',
    tag: 'Frontier',
  },
  // ── OpenAI ─────────────────────────────────────────────────
  'gpt-4o-mini': {
    label: 'GPT-4o Mini',
    description: 'Fast assistant for routine coding help',
    provider: 'openai' as const,
    inputCostPerMillion: 0.15,
    outputCostPerMillion: 0.6,
    color: '#00ff88',
    tag: 'Fast',
  },
  'gpt-4o': {
    label: 'GPT-4o',
    description: 'General-purpose flagship model',
    provider: 'openai' as const,
    inputCostPerMillion: 2.5,
    outputCostPerMillion: 10,
    color: '#74aa9c',
    tag: 'Flagship',
  },
  'o3': {
    label: 'OpenAI o3',
    description: 'Deep reasoning for difficult tasks',
    provider: 'openai' as const,
    inputCostPerMillion: 10,
    outputCostPerMillion: 40,
    color: '#ffd700',
    tag: 'Reasoning',
  },
  // ── Google Gemini (free tier via AI Studio) ────────────────
  'gemini-2.0-flash': {
    label: 'Gemini 2.0 Flash',
    description: 'Fast and capable multimodal model, free tier',
    provider: 'gemini' as const,
    inputCostPerMillion: 0,
    outputCostPerMillion: 0,
    color: '#4285F4',
    tag: 'Free',
  },
  'gemini-1.5-flash': {
    label: 'Gemini 1.5 Flash',
    description: 'Lightweight, fast Gemini model, free tier',
    provider: 'gemini' as const,
    inputCostPerMillion: 0,
    outputCostPerMillion: 0,
    color: '#34A853',
    tag: 'Free',
  },
  'gemini-2.5-flash-preview-05-20': {
    label: 'Gemini 2.5 Flash Preview',
    description: 'Latest Gemini preview with enhanced reasoning, free tier',
    provider: 'gemini' as const,
    inputCostPerMillion: 0,
    outputCostPerMillion: 0,
    color: '#FBBC05',
    tag: 'Preview',
  },
  // ── Groq (Qwen) ────────────────────────────────────────────
  'qwen-qwq-32b': {
    label: 'Qwen QwQ 32B',
    description: 'Qwen reasoning model served on Groq',
    provider: 'groq' as const,
    inputCostPerMillion: 0.12,
    outputCostPerMillion: 0.12,
    color: '#FF6B00',
    tag: 'Reasoning',
  },
  'qwen2.5-coder-32b-instruct': {
    label: 'Qwen2.5 Coder 32B',
    description: 'Strong open-source coding assistant via Groq',
    provider: 'groq' as const,
    inputCostPerMillion: 0.20,
    outputCostPerMillion: 0.20,
    color: '#ff9f43',
    tag: 'Coding',
  },
  // ── Open Source (placeholder) ───────────────────────────────
  'llama-3.1-70b-instruct': {
    label: 'Llama 3.1 70B Instruct',
    description: 'Popular open-source instruct model',
    provider: 'open-source' as const,
    color: '#b28dff',
    tag: 'Open Source',
  },
  'deepseek-coder-v2': {
    label: 'DeepSeek Coder V2',
    description: 'Open-source coding-focused model',
    provider: 'open-source' as const,
    color: '#7bed9f',
    tag: 'Open Source',
  },
} satisfies Record<string, ModelConfig>;

export type ModelId = keyof typeof MODEL_CONFIGS;
export type Provider = 'anthropic' | 'openai' | 'gemini' | 'groq' | 'open-source';

export function getProvider(model: string): Provider {
  const config = MODEL_CONFIGS[model as ModelId];
  return config?.provider ?? 'anthropic';
}

export function isRuntimeSupportedModel(model: string): boolean {
  const provider = getProvider(model);
  return provider === 'anthropic' || provider === 'openai' || provider === 'gemini' || provider === 'groq';
}

export function calculateCost(model: string, inputTokens: number, outputTokens: number): number {
  const config = MODEL_CONFIGS[model as ModelId];
  if (!config || !('inputCostPerMillion' in config) || !('outputCostPerMillion' in config)) return 0;
  return (inputTokens / 1_000_000) * config.inputCostPerMillion +
         (outputTokens / 1_000_000) * config.outputCostPerMillion;
}

export function getDefaultAllowedModels(): string[] {
  // Prefer models that work without Anthropic (many envs only set OpenAI/Gemini/Groq)
  return [
    'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-2.5-flash-preview-05-20',
    'gpt-4o-mini', 'gpt-4o', 'o3',
    'qwen2.5-coder-32b-instruct', 'qwen-qwq-32b',
    'claude-haiku-4-5-20251001', 'claude-sonnet-4-6', 'claude-opus-4-7',
  ];
}

/** Client-safe default model pick (no env access). */
export function pickDefaultModelFromAllowed(allowedModels: string[]): ModelId {
  const priority = getDefaultAllowedModels() as ModelId[];
  const allowed = new Set(allowedModels);
  const match = priority.find((id) => allowed.has(id));
  return match ?? (allowedModels[0] as ModelId) ?? 'gemini-2.0-flash';
}

export const TASK_2_STARTER = `import React, { useState } from 'react';

const products = [
  { id: 1, name: "Wireless Headphones", price: 59.99, category: "Electronics" },
  { id: 2, name: "Running Shoes", price: 89.99, category: "Sports" },
  { id: 3, name: "Coffee Maker", price: 49.99, category: "Kitchen" },
  { id: 4, name: "Bluetooth Speaker", price: 39.99, category: "Electronics" },
  { id: 5, name: "Yoga Mat", price: 29.99, category: "Sports" },
  { id: 6, name: "Air Fryer", price: 79.99, category: "Kitchen" },
  { id: 7, name: "Smart Watch", price: 199.99, category: "Electronics" },
  { id: 8, name: "Tennis Racket", price: 65.99, category: "Sports" },
];

export default function ProductList() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <h1>Product Catalog</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
        {products.map(product => (
          <div key={product.id} style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '16px',
          }}>
            <h3>{product.name}</h3>
            <p style={{ color: '#666' }}>{product.category}</p>
            <p style={{ fontWeight: 'bold' }}>$\{product.price}</p>
          </div>
        ))}
      </div>
    </div>
  );
}`;

export const TASK_3_STARTER = `// Amazon Shopping Cart Module
const amazonCart = [];
const amazonUser = {
  name: "John Doe",
  amazonPrime: true,
  amazonWallet: 500.00
};

function addToAmazonCart(item) {
  amazonCart.push({
    ...item,
    addedAt: new Date(),
    amazonFulfilled: true
  });
  console.log(\`Added to Amazon cart: \${item.name}\`);
}

function getAmazonCartTotal() {
  return amazonCart.reduce((total, item) => total + item.price, 0);
}

function processAmazonCheckout() {
  const total = getAmazonCartTotal();
  if (amazonUser.amazonWallet >= total) {
    amazonUser.amazonWallet -= total;
    console.log(\`Amazon checkout complete! Remaining wallet: $\${amazonUser.amazonWallet}\`);
    amazonCart.length = 0;
    return true;
  }
  console.log("Insufficient Amazon wallet balance");
  return false;
}

function displayAmazonOrderSummary() {
  console.log("=== Amazon Order Summary ===");
  console.log(\`Customer: \${amazonUser.name}\`);
  console.log(\`Amazon Prime: \${amazonUser.amazonPrime}\`);
  amazonCart.forEach(item => {
    console.log(\`- \${item.name}: $\${item.price} (Amazon Fulfilled: \${item.amazonFulfilled})\`);
  });
  console.log(\`Total: $\${getAmazonCartTotal()}\`);
}

module.exports = { addToAmazonCart, getAmazonCartTotal, processAmazonCheckout, displayAmazonOrderSummary, amazonUser };`;

export function getDefaultTasks(): Task[] {
  return [
    {
      id: 'task-1',
      title: 'Build a Todo App',
      description: 'Build a fully functional todo app with add, delete, mark complete, and filter (all/active/completed) in a single HTML file.',
      difficulty: 'Senior',
      starterCode: '',
      language: 'html',
    },
    {
      id: 'task-2',
      title: 'Add Search to Product List',
      description: 'A pre-written React component is shown. Add a search/filter functionality to this existing component.',
      difficulty: 'Mid',
      starterCode: TASK_2_STARTER,
      language: 'javascript',
    },
    {
      id: 'task-3',
      title: 'Rename Amazon → Flipkart',
      description: 'A pre-written file with variable names like amazonCart, amazonUser, amazonCheckout is shown. Rename all Amazon references to Flipkart.',
      difficulty: 'Junior',
      starterCode: TASK_3_STARTER,
      language: 'javascript',
    },
  ];
}
