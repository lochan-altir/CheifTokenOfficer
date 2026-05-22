export const PROMPT_SKILLS_PROMPT = `
Prompt Skills Evaluation Criteria:
- prompt_quality_score: Evaluate the quality of individual prompts written by the candidate.
- Look for specificity: did the candidate give clear context, constraints, and expected output in their prompts?
- Look for efficiency: did the candidate avoid vague or overly broad requests like "fix this" or "make it better" with no context?
- Look for iteration awareness: did the candidate refine their prompts based on prior AI responses, showing adaptability?
- Reward prompts that include relevant code snippets, task context, and explicit requirements.
- Penalize prompts that are generic, context-free, or repeat the same failed approach without adjustment.
- A candidate who writes 3 precise, well-scoped prompts to completion beats one who writes 10 unfocused prompts.
`.trim();
