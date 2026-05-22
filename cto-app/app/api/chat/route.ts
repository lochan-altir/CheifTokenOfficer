import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';
import { isModelConfigured, providerConfigError } from '@/lib/api-keys';
import { calculateCost, getProvider, isRuntimeSupportedModel } from '@/lib/types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const geminiAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const groq = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1' });

const SYSTEM_PROMPT = `You are an expert coding assistant helping a software engineer complete a coding task.
Be concise and practical. When providing code, always wrap it in a single code block with the appropriate language tag.
If the user asks for code changes, provide the complete updated file content.
Keep explanations brief — engineers prefer working code over long explanations.`;

async function callAnthropic(model: string, prompt: string, taskContext: string) {
  const message = await anthropic.messages.create({
    model,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      { role: 'user', content: taskContext ? `Task context: ${taskContext}\n\n${prompt}` : prompt },
    ],
  });

  const inputTokens = message.usage.input_tokens;
  const outputTokens = message.usage.output_tokens;
  const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
  return { responseText, inputTokens, outputTokens };
}

async function callOpenAI(model: string, prompt: string, taskContext: string) {
  const userContent = taskContext ? `Task context: ${taskContext}\n\n${prompt}` : prompt;

  // o3 uses the responses API and doesn't support system messages the same way
  const isReasoningModel = model === 'o3' || model === 'o1' || model.startsWith('o1-') || model.startsWith('o3-');

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = isReasoningModel
    ? [{ role: 'user', content: `${SYSTEM_PROMPT}\n\n${userContent}` }]
    : [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ];

  const params: OpenAI.Chat.ChatCompletionCreateParamsNonStreaming = {
    model,
    messages,
    max_completion_tokens: 4096,
  };

  const completion = await openai.chat.completions.create(params);

  const inputTokens = completion.usage?.prompt_tokens ?? 0;
  const outputTokens = completion.usage?.completion_tokens ?? 0;
  const responseText = completion.choices[0]?.message?.content ?? '';
  return { responseText, inputTokens, outputTokens };
}

async function callGemini(model: string, prompt: string, taskContext: string) {
  const geminiModel = geminiAI.getGenerativeModel({
    model,
    systemInstruction: SYSTEM_PROMPT,
  });
  const userContent = taskContext ? `Task context: ${taskContext}\n\n${prompt}` : prompt;
  const result = await geminiModel.generateContent(userContent);
  const response = result.response;
  return {
    responseText: response.text(),
    inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

async function callGroq(model: string, prompt: string, taskContext: string) {
  const userContent = taskContext ? `Task context: ${taskContext}\n\n${prompt}` : prompt;
  const completion = await groq.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
    max_tokens: 4096,
  });
  return {
    responseText: completion.choices[0]?.message?.content ?? '',
    inputTokens: completion.usage?.prompt_tokens ?? 0,
    outputTokens: completion.usage?.completion_tokens ?? 0,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { prompt, model, taskContext } = await req.json();

    if (!prompt || !model) {
      return NextResponse.json({ error: 'Missing prompt or model' }, { status: 400 });
    }

    if (!isRuntimeSupportedModel(model)) {
      return NextResponse.json(
        { error: `Model "${model}" is configured but not connected to a runtime provider yet.` },
        { status: 400 },
      );
    }

    const provider = getProvider(model);

    if (!isModelConfigured(model)) {
      return NextResponse.json({ error: providerConfigError(provider) }, { status: 503 });
    }

    const { responseText, inputTokens, outputTokens } =
      provider === 'openai'
        ? await callOpenAI(model, prompt, taskContext ?? '')
        : provider === 'gemini'
        ? await callGemini(model, prompt, taskContext ?? '')
        : provider === 'groq'
        ? await callGroq(model, prompt, taskContext ?? '')
        : await callAnthropic(model, prompt, taskContext ?? '');

    const cost = calculateCost(model, inputTokens, outputTokens);

    return NextResponse.json({ response: responseText, inputTokens, outputTokens, cost, provider });
  } catch (error: unknown) {
    console.error('Chat API error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
