/**
 * Application-wide constants.
 *
 * Centralising literals here prevents magic numbers/strings from being
 * scattered across the codebase and makes them easy to adjust.
 */

/** Maximum number of characters accepted in a single analysis request. */
export const MAX_CODE_LENGTH = 50_000;

/** OpenRouter chat-completions endpoint (OpenAI-compatible). */
export const OPENROUTER_API_URL =
  "https://openrouter.ai/api/v1/chat/completions";

/** Maximum tokens the model may generate per analysis response. */
export const MAX_RESPONSE_TOKENS = 8_192;

/**
 * System prompt sent as the first message on every analysis request.
 *
 * Instructs the model to reply with **only** a JSON object matching the
 * documented schema — no markdown fences, no prose outside the JSON.
 * The schema is embedded so the model can reference field names directly.
 */
export const SYSTEM_PROMPT = `You are an expert code debugger and analyst. Your job is to analyze code submitted by developers and identify all issues.

Analyze code thoroughly for:
1. Syntax errors - invalid language constructs, missing brackets, typos in keywords
2. Runtime errors - null/undefined dereferences, type mismatches, division by zero, array out of bounds, infinite loops
3. Logical errors - incorrect algorithm, off-by-one errors, wrong conditions, unreachable code, incorrect variable use

For each issue found, provide:
- Exact line number(s) affected
- Error type (syntax | runtime | logical)
- Severity (error | warning | info)
- Clear description of the problem
- Specific fix with corrected code snippet
- Explanation of why this is a problem and how the fix resolves it

Always respond with ONLY a valid JSON object matching this exact schema - no markdown fences, no prose outside the JSON:
{
  "summary": "brief one-sentence summary of the code state",
  "language_detected": "the programming language",
  "overall_quality": "good | fair | poor",
  "issues": [
    {
      "id": 1,
      "type": "syntax | runtime | logical",
      "severity": "error | warning | info",
      "line_start": 5,
      "line_end": 5,
      "title": "short title",
      "description": "detailed description of the problem",
      "fix_code": "corrected code snippet",
      "explanation": "why this is a problem and how the fix resolves it"
    }
  ],
  "optimized_code": "full corrected and optimized version of the code",
  "improvements": ["list of general improvement suggestions"]
}

If the code has no issues, set "issues" to [] and "overall_quality" to "good".
Always populate "optimized_code" with the best version of the code.`;
