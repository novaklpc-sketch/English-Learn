export type Cefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type PhaseId = 1 | 2 | 3;

export interface SpeakingAssessment {
  range: Cefr;
  accuracy: Cefr;
  fluency: Cefr;
  coherence: Cefr;
  overall: Cefr;
  tips: string[];
}

export interface Profile {
  comprehension: Cefr | null;
  efsetScore: number | null;
  speaking: SpeakingAssessment | null;
  speakingTranscript: string;
  entryLevel: Cefr | null;
  phase: PhaseId | null;
  diagnosedAt: string | null;
}

export type Theme = "auto" | "light" | "dark";

export interface Settings {
  apiKey: string;
  theme: Theme;
  model: string;
  voiceURI: string;
  speechRate: number;
  dailyMinutes: number;
}

export interface Card {
  id: string;
  front: string;
  back: string;
  note: string;
  createdAt: string;
  due: string; // YYYY-MM-DD
  interval: number; // dias
  ease: number;
  reps: number;
  lapses: number;
}

export interface ReviewLog {
  date: string; // YYYY-MM-DD
  cardId: string;
  grade: Grade;
}

export type Grade = "again" | "hard" | "good" | "easy";

export interface SessionLog {
  date: string; // YYYY-MM-DD
  minutes: number;
  blocksDone: string[];
}

export interface Monologue {
  id: string;
  date: string;
  prompt: string;
  transcript: string;
  durationSec: number;
  wpm: number;
  longPauses: number;
}

export interface TrackState {
  phase: PhaseId;
  /** índice da tarefa atual dentro da fase */
  taskIndex: number;
  /** data (YYYY-MM-DD) em que a tarefa atual começou */
  taskStartedAt: string;
}

export interface AppState {
  version: 1;
  profile: Profile;
  settings: Settings;
  track: TrackState;
  cards: Card[];
  reviews: ReviewLog[];
  sessions: SessionLog[];
  monologues: Monologue[];
}

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export interface FeedbackError {
  said: string;
  hint: string;
  correct: string;
  explanation: string;
}

export interface Feedback {
  errors: FeedbackError[];
  expressions: { instead_of: string; natural: string }[];
  strength: string;
}
