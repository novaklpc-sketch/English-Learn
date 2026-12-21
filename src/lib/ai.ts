import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Task } from "../data/tasks";
import type { ChatTurn, Feedback, Settings, SpeakingAssessment } from "./types";

/** Modelos que aceitam fallback do lado do servidor quando o pedido é recusado. */
const SERVER_FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

export class AiError extends Error {}

function client(settings: Settings): Anthropic {
  if (!settings.apiKey.trim()) {
    throw new AiError("Configure a sua chave da API da Anthropic em Configurações.");
  }
  // Uso pessoal: a chave fica só no navegador do próprio usuário.
  return new Anthropic({ apiKey: settings.apiKey.trim(), dangerouslyAllowBrowser: true });
}

export function friendlyError(error: unknown): string {
  if (error instanceof AiError) return error.message;
  if (error instanceof Anthropic.AuthenticationError) return "Chave da API inválida. Confira em Configurações.";
  if (error instanceof Anthropic.PermissionDeniedError) return "A chave não tem permissão para este modelo.";
  if (error instanceof Anthropic.NotFoundError) return "Modelo não encontrado. Escolha outro em Configurações.";
  if (error instanceof Anthropic.RateLimitError) return "Limite de uso atingido. Espere um pouco e tente de novo.";
  if (error instanceof Anthropic.BadRequestError) return `Pedido recusado pela API: ${error.message}`;
  if (error instanceof Anthropic.APIConnectionError) return "Sem conexão com a API. Verifique a internet.";
  if (error instanceof Anthropic.APIError) return `Erro da API (${error.status ?? "?"}): ${error.message}`;
  return error instanceof Error ? error.message : String(error);
}

export function conversationSystemPrompt(task: Task, level: string): string {
  return [
    "You are an English conversation partner for a Brazilian professional who is learning English for work.",
    `The learner's level is ${level}. Adapt your vocabulary and sentence length to this level, and stretch them slightly.`,
    `Scenario: ${task.scenario}`,
    `Your role: ${task.aiRole}.`,
    "Rules:",
    "- Stay in character for the whole conversation and speak only English.",
    "- Keep each turn short: 1 to 3 sentences, so the learner speaks more than you.",
    "- Ask follow-up questions that make the learner explain, justify and give examples.",
    "- Do not correct the learner's mistakes during the conversation. Feedback comes later, in a separate step.",
    "- If the learner writes in Portuguese, reply in simple English and encourage them to try in English.",
    "- Your replies are read aloud by a speech synthesizer, so write plain sentences without markdown, lists or emojis.",
    "- Start the conversation yourself with a natural opening line for the scenario.",
  ].join("\n");
}

function toMessages(turns: ChatTurn[]): Anthropic.MessageParam[] {
  // A conversa precisa começar com uma mensagem do usuário.
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: "(The conversation starts now. Please open it.)" }];
  for (const t of turns) messages.push({ role: t.role, content: t.text });
  return messages;
}

/** Gera a próxima fala da IA, com o texto chegando aos poucos em onText. */
export async function streamReply(
  settings: Settings,
  system: string,
  turns: ChatTurn[],
  onText: (textSoFar: string) => void,
): Promise<string> {
  const anthropic = client(settings);
  const useFallback = SERVER_FALLBACK_MODELS.has(settings.model);
  const stream = anthropic.beta.messages.stream({
    model: settings.model,
    max_tokens: 16000,
    system,
    messages: toMessages(turns),
    output_config: { effort: "low" },
    ...(useFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
  });
  let text = "";
  stream.on("text", (delta) => {
    text += delta;
    onText(text);
  });
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") {
    throw new AiError("O modelo recusou responder a esta mensagem. Tente reformular.");
  }
  return text.trim();
}

const FeedbackSchema = z.object({
  errors: z
    .array(
      z.object({
        said: z.string().describe("The learner's original sentence, quoted exactly."),
        hint: z.string().describe("A short prompt in English that pushes the learner to self-correct without giving the answer."),
        correct: z.string().describe("The corrected sentence."),
        explanation: z.string().describe("A one-sentence explanation in Brazilian Portuguese."),
      }),
    )
    .describe("The 3 most important errors, or fewer if there were fewer."),
  expressions: z
    .array(z.object({ instead_of: z.string(), natural: z.string() }))
    .describe("3 more natural expressions the learner could have used."),
  strength: z.string().describe("One thing the learner did well, in Brazilian Portuguese."),
});

export async function getFeedback(settings: Settings, task: Task, level: string, turns: ChatTurn[]): Promise<Feedback> {
  const anthropic = client(settings);
  const transcript = turns.map((t) => `${t.role === "user" ? "LEARNER" : "PARTNER"}: ${t.text}`).join("\n");
  const response = await anthropic.messages.parse({
    model: settings.model,
    max_tokens: 16000,
    output_config: { effort: "medium", format: zodOutputFormat(FeedbackSchema) },
    system:
      "You are an English teacher giving feedback to a Brazilian professional after a role-play. " +
      "Focus on the errors that most affect clarity and professionalism. Ignore small transcription glitches from speech recognition.",
    messages: [
      {
        role: "user",
        content: `Learner level: ${level}\nScenario: ${task.scenario}\n\nTranscript:\n${transcript}\n\nGive feedback on the LEARNER's turns only.`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new AiError("O modelo recusou gerar o feedback.");
  if (!response.parsed_output) throw new AiError("Não foi possível ler o feedback. Tente de novo.");
  return response.parsed_output;
}

const ExplainSchema = z.object({
  meaning: z.string().describe("What the excerpt means, in Brazilian Portuguese, in 1 or 2 sentences."),
  items: z
    .array(
      z.object({
        expression: z.string().describe("The expression exactly as it appears in the excerpt."),
        kind: z.enum(["gíria", "phrasal verb", "redução", "expressão", "gramática"]),
        explanation: z.string().describe("Short explanation in Brazilian Portuguese, including how it is pronounced if it is a reduction."),
        standard: z.string().describe("The standard, neutral English version of the expression."),
      }),
    )
    .describe("Up to 4 items worth learning, most useful first."),
});

export type LyricsExplanation = z.infer<typeof ExplainSchema>;

/** Explica um trecho curto de letra (no máximo 2 versos). */
export async function explainLyrics(settings: Settings, lines: string[], song: { title: string; artist: string }, level: string): Promise<LyricsExplanation> {
  const anthropic = client(settings);
  const excerpt = lines.slice(0, 2).join("\n");
  const response = await anthropic.messages.parse({
    model: settings.model,
    max_tokens: 16000,
    output_config: { effort: "low", format: zodOutputFormat(ExplainSchema) },
    system:
      "You are an English teacher helping a Brazilian professional learn English through songs. " +
      "Explain only the short excerpt you receive. Do not quote or reproduce any other part of the song.",
    messages: [
      {
        role: "user",
        content: `Learner level: ${level}\nSong: "${song.title}" by ${song.artist}\n\nExcerpt:\n${excerpt}\n\nExplain slang, phrasal verbs, sound reductions (like gonna) and anything a learner at this level would not understand.`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new AiError("O modelo recusou explicar este trecho.");
  if (!response.parsed_output) throw new AiError("Não foi possível ler a explicação. Tente de novo.");
  return response.parsed_output;
}

const CEFR = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
const AssessmentSchema = z.object({
  range: CEFR,
  accuracy: CEFR,
  fluency: CEFR,
  coherence: CEFR,
  overall: CEFR,
  tips: z.array(z.string()).describe("The 3 changes that would most raise the level, in Brazilian Portuguese."),
});

export async function assessSpeaking(settings: Settings, transcript: string, durationSec: number): Promise<SpeakingAssessment> {
  const anthropic = client(settings);
  const response = await anthropic.messages.parse({
    model: settings.model,
    max_tokens: 16000,
    output_config: { effort: "medium", format: zodOutputFormat(AssessmentSchema) },
    messages: [
      {
        role: "user",
        content:
          `Below is a speech-recognition transcript of a Brazilian professional speaking English for ${Math.round(durationSec)} seconds without preparation, ` +
          'answering "Tell me about your job and a challenge you faced recently." ' +
          "Estimate the speaking level on the CEFR scale using the CEFR spoken production descriptors for range, accuracy, fluency and coherence. " +
          "Give a level for each criterion and an overall level. Be strict. Ignore punctuation, since the transcript has none.\n\n" +
          transcript,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new AiError("O modelo recusou avaliar a gravação.");
  if (!response.parsed_output) throw new AiError("Não foi possível ler a avaliação. Tente de novo.");
  return response.parsed_output;
}
