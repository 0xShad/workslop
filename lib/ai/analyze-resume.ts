import { GoogleGenAI } from "@google/genai";
import {
  containsPromptLeakage,
  detectPromptInjection,
} from "@/lib/ai/prompt-guard";
import {
  buildResumeTailoringPrompt,
  type ResumeTailoringPromptInput,
} from "@/lib/ai/prompts";
import {
  aiAnalysisResponseSchema,
  type AiAnalysisResponse,
  type AiSuggestion,
} from "@/lib/ai/schemas";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_TIMEOUT_MS = 25000;

export interface GeminiGenerateParams {
  model: string;
  contents: string;
  config: {
    systemInstruction: string;
    responseMimeType: string;
    temperature: number;
  };
}

export interface GeminiContentClient {
  models: {
    generateContent: (
      params: GeminiGenerateParams
    ) => Promise<{ text?: string | null }>;
  };
}

export type AnalyzeResumeWithGeminiResult =
  | { ok: true; analysis: AiAnalysisResponse }
  | {
      ok: false;
      code:
        | "missing_api_key"
        | "timeout"
        | "rate_limited"
        | "invalid_response"
        | "provider_error";
      error: string;
    };

export interface AnalyzeResumeOptions {
  apiKey?: string;
  client?: GeminiContentClient;
  model?: string;
  timeoutMs?: number;
}

function stripJsonCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function reconcileSuggestionsWithResume(
  suggestions: readonly AiSuggestion[],
  resumeContent: ResumeTailoringPromptInput["resumeContent"]
): AiSuggestion[] {
  const reconciled: AiSuggestion[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < suggestions.length; i += 1) {
    const item = suggestions[i];
    const uniqueId = seenIds.has(item.id) ? `${item.id}-${i + 1}` : item.id;

    if (item.targetSection === "summary") {
      seenIds.add(uniqueId);
      reconciled.push({
        ...item,
        id: uniqueId,
        experienceIndex: undefined,
        bulletIndex: undefined,
        originalText: resumeContent.summary,
      });
      continue;
    }

    if (item.targetSection === "experience_bullet") {
      const expIdx = item.experienceIndex;
      const bulletIdx = item.bulletIndex;

      if (
        typeof expIdx !== "number" ||
        typeof bulletIdx !== "number" ||
        expIdx < 0 ||
        expIdx >= resumeContent.experience.length
      ) {
        continue;
      }

      const exp = resumeContent.experience[expIdx];
      if (!exp || bulletIdx < 0 || bulletIdx >= exp.bullets.length) {
        continue;
      }

      seenIds.add(uniqueId);
      reconciled.push({
        ...item,
        id: uniqueId,
        originalText: exp.bullets[bulletIdx],
      });
    }
  }

  return reconciled;
}

function classifyProviderError(err: unknown): {
  code: "timeout" | "rate_limited" | "provider_error";
  error: string;
} {
  const message =
    err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();

  if (message.includes("timeout") || message.includes("timed out")) {
    return {
      code: "timeout",
      error:
        "Gemini took too long to respond. Please try again in a few moments.",
    };
  }

  if (
    message.includes("429") ||
    message.includes("quota") ||
    message.includes("rate limit") ||
    message.includes("resource_exhausted")
  ) {
    return {
      code: "rate_limited",
      error:
        "Gemini is temporarily rate-limited. Please wait a few seconds and try again.",
    };
  }

  if (
    message.includes("api key") ||
    message.includes("permission_denied") ||
    message.includes("unauthenticated") ||
    message.includes("401") ||
    message.includes("403")
  ) {
    return {
      code: "provider_error",
      error:
        "Gemini rejected the configured API key. Please check GEMINI_API_KEY on the server.",
    };
  }

  return {
    code: "provider_error",
    error:
      "We couldn't reach Gemini right now. Please try analyzing again shortly.",
  };
}

export async function analyzeResumeWithGemini(
  input: ResumeTailoringPromptInput,
  options: AnalyzeResumeOptions = {}
): Promise<AnalyzeResumeWithGeminiResult> {
  if (typeof window !== "undefined") {
    throw new Error("analyzeResumeWithGemini can only run on the server.");
  }

  // Hard-block explicit prompt-injection payloads before calling Gemini.
  if (
    detectPromptInjection(input.jobDescription).detected ||
    detectPromptInjection(input.jobTitle).detected
  ) {
    return {
      ok: false,
      code: "invalid_response",
      error:
        "The job description contains disallowed instruction-override text. Please paste only the actual job posting.",
    };
  }

  let client = options.client;

  if (!client) {
    const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
    if (!apiKey) {
      return {
        ok: false,
        code: "missing_api_key",
        error:
          "AI Resume Studio is not configured yet. Add GEMINI_API_KEY to your server environment to enable analysis.",
      };
    }
    client = new GoogleGenAI({ apiKey }) as unknown as GeminiContentClient;
  }

  const prompt = buildResumeTailoringPrompt(input);
  const model = options.model ?? DEFAULT_GEMINI_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_GEMINI_TIMEOUT_MS;

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  try {
    const generationPromise = client.models.generateContent({
      model,
      contents: prompt.userPrompt,
      config: {
        systemInstruction: prompt.systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => {
        reject(new Error("Gemini request timed out."));
      }, timeoutMs);
    });

    const response = await Promise.race([generationPromise, timeoutPromise]);
    const rawText = typeof response?.text === "string" ? response.text : "";

    if (!rawText.trim()) {
      return {
        ok: false,
        code: "invalid_response",
        error:
          "Gemini returned an empty response. Please try analyzing again.",
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripJsonCodeFence(rawText));
    } catch {
      return {
        ok: false,
        code: "invalid_response",
        error:
          "We received a malformed response from Gemini. Please try analyzing again.",
      };
    }

    const validated = aiAnalysisResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        code: "invalid_response",
        error:
          "Gemini's response didn't match our safety format. Please try analyzing again.",
      };
    }

    const reconciledSuggestions = reconcileSuggestionsWithResume(
      validated.data.suggestions,
      input.resumeContent
    ).filter(
      (s) =>
        !containsPromptLeakage(s.suggestedText) &&
        !containsPromptLeakage(s.rationale) &&
        !containsPromptLeakage(s.groundedInFact)
    );

    if (containsPromptLeakage(validated.data.overallNote)) {
      return {
        ok: false,
        code: "invalid_response",
        error:
          "We blocked an unsafe AI response. Please try analyzing again with a standard job posting.",
      };
    }

    return {
      ok: true,
      analysis: {
        overallNote: validated.data.overallNote,
        missingKeywords: validated.data.missingKeywords,
        suggestions: reconciledSuggestions,
      },
    };
  } catch (err) {
    const classified = classifyProviderError(err);
    return {
      ok: false,
      code: classified.code,
      error: classified.error,
    };
  } finally {
    if (timeoutHandle !== undefined) {
      clearTimeout(timeoutHandle);
    }
  }
}
