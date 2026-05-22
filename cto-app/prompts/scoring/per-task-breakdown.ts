export const PER_TASK_BREAKDOWN_PROMPT = `
Per-Task Breakdown Criteria:
- Assess the quality and completeness of the final code for each task.
- Check whether the candidate met the stated task requirements and produced working, correct code.
- Note whether the candidate used an appropriate model difficulty level for the task complexity.
- Comment on time spent relative to the complexity of the task.
- Identify specific strengths or weaknesses visible in the final code output.
- per_task_feedback length must exactly equal the number of tasks in the payload.
- Each feedback string should be 1-2 sentences, direct and evidence-based.
`.trim();
