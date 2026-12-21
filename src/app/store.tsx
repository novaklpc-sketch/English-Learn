import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { advanceTrack, defaultState, loadState, saveState } from "../lib/state";
import { today } from "../lib/dates";
import type { AppState, ChatTurn, Feedback } from "../lib/types";

export type BlockId = "input" | "conversa" | "pronuncia" | "revisao" | "caderno";
export type BlockStatus = "pending" | "running" | "paused" | "done" | "skipped";

export interface BlockDef {
  id: BlockId;
  title: string;
  share: number; // fração do tempo diário
  route: string;
  description: string;
}

export const BLOCKS: BlockDef[] = [
  { id: "input", title: "Ouvir", share: 15 / 60, route: "#/musica", description: "Música com letra ou conteúdo de trabalho no seu nível, sem legenda em português." },
  { id: "conversa", title: "Conversa com IA", share: 20 / 60, route: "#/conversa", description: "Role-play da tarefa da semana, por voz, com feedback no fim." },
  { id: "pronuncia", title: "Pronúncia", share: 10 / 60, route: "#/pronuncia", description: "Repita frases junto com o áudio e treine o som da semana." },
  { id: "revisao", title: "Revisão", share: 10 / 60, route: "#/revisao", description: "Cartões que vencem hoje." },
  { id: "caderno", title: "Caderno de erros", share: 5 / 60, route: "#/revisao?tab=caderno", description: "Erros de hoje viram cartões." },
];

export interface SessionRun {
  date: string;
  status: Record<BlockId, BlockStatus>;
  elapsed: Record<BlockId, number>; // segundos
  finished: boolean;
}

function newRun(): SessionRun {
  const status = {} as Record<BlockId, BlockStatus>;
  const elapsed = {} as Record<BlockId, number>;
  for (const b of BLOCKS) {
    status[b.id] = "pending";
    elapsed[b.id] = 0;
  }
  return { date: today(), status, elapsed, finished: false };
}

export interface ChatSession {
  taskId: string;
  turns: ChatTurn[];
  feedback: Feedback | null;
}

interface Store {
  state: AppState;
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  replace: (s: AppState) => void;
  run: SessionRun;
  setBlock: (id: BlockId, status: BlockStatus) => void;
  finishSession: () => void;
  resetSession: () => void;
  /** Soma tempo de prática feito fora do cronômetro (por exemplo, na tela Música). */
  addPractice: (id: BlockId, seconds: number) => void;
  chat: ChatSession | null;
  setChat: (c: ChatSession | null) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => defaultState());
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<SessionRun>(newRun);
  const [chat, setChat] = useState<ChatSession | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    loadState().then((s) => {
      loadedRef.current = true;
      setState({ ...s, track: advanceTrack(s.track) });
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (loadedRef.current) void saveState(state);
  }, [state]);

  // Cronômetro do bloco em andamento.
  useEffect(() => {
    const anyRunning = Object.values(run.status).includes("running");
    if (!anyRunning) return;
    const t = setInterval(() => {
      setRun((r) => {
        const elapsed = { ...r.elapsed };
        for (const b of BLOCKS) if (r.status[b.id] === "running") elapsed[b.id] += 1;
        return { ...r, elapsed };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [run.status]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const replace = useCallback((s: AppState) => setState(s), []);

  const setBlock = useCallback((id: BlockId, status: BlockStatus) => {
    setRun((r) => {
      const next = { ...r.status };
      if (status === "running") {
        for (const b of BLOCKS) if (next[b.id] === "running") next[b.id] = "paused";
      }
      next[id] = status;
      return { ...r, status: next };
    });
  }, []);

  const finishSession = useCallback(() => {
    if (run.finished) return;
    const status = { ...run.status };
    for (const b of BLOCKS) if (status[b.id] === "running" || status[b.id] === "paused") status[b.id] = "done";
    const seconds = Object.values(run.elapsed).reduce((a, b) => a + b, 0);
    const blocksDone = BLOCKS.filter((b) => status[b.id] === "done").map((b) => b.id);
    const log = { date: run.date, minutes: Math.max(1, Math.round(seconds / 60)), blocksDone };
    setState((s) => ({ ...s, sessions: [...s.sessions, log] }));
    setRun({ ...run, status, finished: true });
  }, [run]);

  const resetSession = useCallback(() => setRun(newRun()), []);

  const addPractice = useCallback((id: BlockId, seconds: number) => {
    if (seconds <= 0) return;
    setRun((r) => {
      if (r.finished) return r;
      const status = { ...r.status };
      if (status[id] === "pending") status[id] = "paused";
      return { ...r, status, elapsed: { ...r.elapsed, [id]: r.elapsed[id] + Math.round(seconds) } };
    });
  }, []);

  const value = useMemo(
    () => ({ state, ready, update, replace, run, setBlock, finishSession, resetSession, addPractice, chat, setChat }),
    [state, ready, update, replace, run, setBlock, finishSession, resetSession, addPractice, chat],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fora do StoreProvider");
  return s;
}
