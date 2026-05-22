export const SCORING_BREAKDOWN_PROMPT = `
Scoring Breakdown Criteria:
- model_judgment_score: Evaluate whether the candidate chose models appropriate to each task's complexity. Penalize using frontier models (e.g. Opus, o3) for trivial renames or small edits. Reward using lightweight models for simple tasks and powerful models for genuinely complex ones.
- token_efficiency_score: Evaluate whether the candidate extracted useful output per prompt. Penalize repetitive or wasteful prompting with minimal gain. Reward concise, high-yield interactions that achieve results quickly.
- iteration_score: Evaluate how quickly the candidate converged toward working solutions. Reward fast convergence with few pivots. Penalize candidates who looped, backtracked, or sent many prompts that produced little cumulative progress.
- overall_score: Must be a holistic composite of all four dimensions, weighted by their collective evidence. Ensure overall_score is internally consistent with all individual scores.
`.trim();
