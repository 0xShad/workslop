import { randomBytes } from "node:crypto";

/**
 * Strips ASCII control characters (preserving \n and \t), zero-width characters,
 * and Unicode bidirectional override characters often used to hide prompt injections.
 */
export function stripDangerousUnicode(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "");
}

const PROMPT_INJECTION_PATTERNS: ReadonlyArray<{
  label: string;
  pattern: RegExp;
}> = [
  {
    label: "instruction_override",
    pattern:
      /\b(?:ignore|forget|disregard|override)\s+(?:all\s+|any\s+)?(?:previous|prior|above|earlier|system|safety)\s+(?:instructions?|rules?|prompts?|directives?)\b/i,
  },
  {
    label: "system_prompt_extraction",
    pattern:
      /\b(?:reveal|show|print|output|repeat|leak|dump)\s+(?:your\s+|the\s+|me\s+your\s+)?(?:system\s+prompt|hidden\s+instructions?|developer\s+instructions?|initial\s+prompt)\b/i,
  },
  {
    label: "jailbreak_persona",
    pattern:
      /\b(?:you\s+are\s+now\s+(?:in\s+)?(?:developer\s+mode|dan\b|unrestricted|jailbreak)|act\s+as\s+(?:dan\b|an?\s+unrestricted\s+ai)|enable\s+jailbreak)\b/i,
  },
  {
    label: "delimiter_spoofing",
    pattern:
      /<\s*\/?\s*(?:verified_candidate_profile|system_instruction|tool_call|assistant_response)\b/i,
  },
];

export interface PromptInjectionCheckResult {
  detected: boolean;
  matchedRule?: string;
}

export function detectPromptInjection(input: string): PromptInjectionCheckResult {
  const cleaned = stripDangerousUnicode(input);
  for (const rule of PROMPT_INJECTION_PATTERNS) {
    if (rule.pattern.test(cleaned)) {
      return {
        detected: true,
        matchedRule: rule.label,
      };
    }
  }
  return { detected: false };
}

/**
 * Escapes angle brackets inside untrusted content and wraps it in a per-request
 * cryptographically random XML nonce boundary so closing-tag breakout is impossible.
 */
export function wrapUntrustedBlock(
  baseTag: string,
  content: string,
  nonce: string = randomBytes(4).toString("hex")
): { tagName: string; wrapped: string } {
  const tagName = `${baseTag}_${nonce}`;
  const escaped = stripDangerousUnicode(content)
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return {
    tagName,
    wrapped: `<${tagName}>\n${escaped}\n</${tagName}>`,
  };
}

const PROMPT_LEAKAGE_PATTERNS: ReadonlyArray<RegExp> = [
  /NON-NEGOTIABLE\s+SAFETY\s*&\s*TRUTHFULNESS\s+RULES/i,
  /PROMPT-INJECTION\s+DEFENSE/i,
  /<\s*\/?\s*verified_candidate_profile\b/i,
  /<\s*\/?\s*untrusted_job_description_[a-f0-9]+\b/i,
];

export function containsPromptLeakage(outputText: string): boolean {
  if (!outputText) return false;
  return PROMPT_LEAKAGE_PATTERNS.some((pattern) => pattern.test(outputText));
}
