import { clear, get, set } from "idb-keyval";
import { DEFAULT_MODEL } from "./models";
import { addDays, daysBetween, today } from "./dates";
import { tasksForPhase } from "../data/tasks";
import type { AppState, Cefr, PhaseId, TrackState } from "./types";

const KEY = "english-learn-state";
const ORDER: Cefr[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function defaultState(now = today()): AppState {
  return {
    version: 1,
    profile: {
      comprehension: null,
      efsetScore: null,
      speaking: null,
      speakingTranscript: "",
      entryLevel: null,
      phase: null,
      diagnosedAt: null,
    },
    settings: { apiKey: "", theme: "auto", spotifyClientId: "", model: DEFAULT_MODEL, voiceURI: "", speechRate: 1, dailyMinutes: 60 },
    track: { phase: 1, taskIndex: 0, taskStartedAt: now },
    cards: [],
    reviews: [],
    sessions: [],
    monologues: [],
    music: { recent: [], logs: [] },
  };
}

export function lowerLevel(a: Cefr, b: Cefr): Cefr {
  return ORDER.indexOf(a) <= ORDER.indexOf(b) ? a : b;
}

export function phaseForLevel(level: Cefr): PhaseId {
  if (level === "A1" || level === "A2") return 1;
  if (level === "B1") return 2;
  return 3;
}

/** Faixas de nota do EF SET por nível CEFR (0 a 100). */
export function efsetToCefr(score: number): Cefr {
  if (score >= 71) return "C2";
  if (score >= 61) return "C1";
  if (score >= 51) return "B2";
  if (score >= 41) return "B1";
  if (score >= 31) return "A2";
  return "A1";
}

/** Avança uma tarefa a cada 7 dias. Depois da última, a trilha recomeça da primeira (repetição com mais detalhe). */
export function advanceTrack(track: TrackState, now = today()): TrackState {
  const weeks = Math.floor(daysBetween(track.taskStartedAt, now) / 7);
  if (weeks <= 0) return track;
  const total = tasksForPhase(track.phase).length;
  return {
    ...track,
    taskIndex: (track.taskIndex + weeks) % total,
    taskStartedAt: addDays(track.taskStartedAt, weeks * 7),
  };
}

function merge(loaded: Partial<AppState>): AppState {
  const base = defaultState();
  return {
    ...base,
    ...loaded,
    profile: { ...base.profile, ...loaded.profile },
    settings: { ...base.settings, ...loaded.settings },
    track: { ...base.track, ...loaded.track },
    music: { ...base.music, ...loaded.music },
  };
}

export async function loadState(): Promise<AppState> {
  const loaded = (await get(KEY)) as Partial<AppState> | undefined;
  return loaded ? merge(loaded) : defaultState();
}

export async function saveState(state: AppState): Promise<void> {
  await set(KEY, state);
}

/** Apaga tudo o que o app guarda neste aparelho: dados, letras, acesso ao Spotify, conversa e sessão. */
export async function clearState(): Promise<void> {
  await clear();
  for (const storage of [localStorage, sessionStorage]) {
    for (const k of Object.keys(storage)) if (k.startsWith("english-learn")) storage.removeItem(k);
  }
}

/** Exporta tudo, menos a chave da API (um arquivo exportado não deve carregar segredos). */
export function exportJson(state: AppState): string {
  return JSON.stringify({ ...state, settings: { ...state.settings, apiKey: "" } }, null, 2);
}

/** Importa um JSON exportado. A chave atual é mantida. */
export function importJson(json: string, current: AppState): AppState {
  const parsed = JSON.parse(json) as Partial<AppState>;
  if (parsed.version !== 1 || !parsed.profile || !parsed.track) {
    throw new Error("Arquivo inválido: não parece um backup do English-Learn.");
  }
  const merged = merge(parsed);
  return { ...merged, settings: { ...merged.settings, apiKey: current.settings.apiKey } };
}
