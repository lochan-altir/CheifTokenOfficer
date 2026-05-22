import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';
import { isProviderConfigured, providerConfigError } from '@/lib/api-keys';
import { ASSESSMENT_EVALUATOR_PROMPT } from '@/prompts/scoring/assessment-evaluator';
import { PER_TASK_BREAKDOWN_PROMPT } from '@/prompts/scoring/per-task-breakdown';
import { SCORING_BREAKDOWN_PROMPT } from '@/prompts/scoring/scoring-breakdown';
import { PROMPT_SKILLS_PROMPT } from '@/prompts/scoring/prompt-skills';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function buildScoringPrompt(): string {
  return [
    ASSESSMENT_EVALUATOR_PROMPT,
    `=== Per-Task Breakdown Criteria ===\n${PER_TASK_BREAKDOWN_PROMPT}`,
    `=== Scoring Breakdown Criteria ===\n${SCORING_BREAKDOWN_PROMPT}`,
    `=== Prompt Skills Evaluation Criteria ===\n${PROMPT_SKILLS_PROMPT}`,
  ].join('\n\n');
}

export async function POST(req: NextRequest) {
  try {
    if (!isProviderConfigured('openai')) {
      return NextResponse.json({ error: providerConfigError('openai') }, { status: 503 });
    }

    const { logs, tasks } = await req.json();
    const template = buildScoringPrompt();
    const scoringPrompt = `${template}\n\nAssessment payload:\n${JSON.stringify({ logs, tasks }, null, 2)}`;

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      max_completion_tokens: 1200,
      messages: [{ role: 'user', content: scoringPrompt }],
    });

    const responseText = completion.choices[0]?.message?.content ?? '{}';

    let analysis;
    try {
      analysis = JSON.parse(responseText.trim());
    } catch {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse AI response as JSON');
      }
    }

    return NextResponse.json({ analysis });
  } catch (error: unknown) {
    console.error('Score API error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
