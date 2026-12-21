import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { advanceTrack, defaultState, loadState, saveState } from "../lib/state";
import { today } from "../lib/dates";
import * as session from "../lib/session";
import type { BlockId, BlockStatus, SessionRun } from "../lib/session";
import type { AppState, ChatTurn, Feedback } from "../lib/types";

export type { BlockId, BlockStatus, SessionRun };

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

export interface ChatSession {
  taskId: string;
  turns: ChatTurn[];
  feedback: Feedback | null;
}

const CHAT_KEY = "english-learn-chat";

function loadChat(): ChatSession | null {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    return raw ? (JSON.parse(raw) as ChatSession) : null;
  } catch {
    return null;
  }
}

interface Store {
  state: AppState;
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  replace: (s: AppState) => void;
  run: SessionRun;
  /** Hora atual, atualizada a cada segundo enquanto uma etapa está em andamento. */
  now: number;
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
  const [restored] = useState(() => session.restore(session.loadRun()));
  const [run, setRun] = useState<SessionRun>(restored.run);
  const [now, setNow] = useState(() => Date.now());
  const [chat, setChatState] = useState<ChatSession | null>(loadChat);
  const loadedRef = useRef(false);

  useEffect(() => {
    loadState().then((s) => {
      loadedRef.current = true;
      // Sessão de um dia anterior que não foi concluída entra no histórico.
      const sessions = restored.carry && !s.sessions.some((x) => x.date === restored.carry!.date) ? [...s.sessions, restored.carry] : s.sessions;
      setState({ ...s, sessions, track: advanceTrack(s.track) });
      setReady(true);
    });
  }, [restored]);

  useEffect(() => {
    if (loadedRef.current) void saveState(state);
  }, [state]);

  useEffect(() => session.saveRun(run), [run]);

  // Relógio da tela enquanto uma etapa está em andamento.
  useEffect(() => {
    if (run.runningId === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [run.runningId]);

  // Ao voltar para o app: atualiza o relógio e troca de dia se a data mudou.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setNow(Date.now());
      setRun((r) => {
        if (r.date === today()) return r;
        const { run: next, carry } = session.restore(r);
        if (carry) setState((s) => (s.sessions.some((x) => x.date === carry.date) ? s : { ...s, sessions: [...s.sessions, carry] }));
        return next;
      });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const replace = useCallback((s: AppState) => setState(s), []);

  const setBlock = useCallback((id: BlockId, status: BlockStatus) => {
    const t = Date.now();
    setNow(t);
    setRun((r) => session.setBlock(r, id, status, t));
  }, []);

  const finishSession = useCallback(() => {
    if (run.finished) return;
    const { run: next, log } = session.finish(run, Date.now());
    setState((s) => ({ ...s, sessions: [...s.sessions, log] }));
    setRun(next);
  }, [run]);

  const resetSession = useCallback(() => setRun(session.newRun()), []);

  const addPractice = useCallback((id: BlockId, seconds: number) => {
    setRun((r) => session.addPractice(r, id, seconds));
  }, []);

  const setChat = useCallback((c: ChatSession | null) => {
    setChatState(c);
    try {
      if (c) localStorage.setItem(CHAT_KEY, JSON.stringify(c));
      else localStorage.removeItem(CHAT_KEY);
    } catch {
      // sem armazenamento: a conversa vale só enquanto o app estiver aberto
    }
  }, []);

  const value = useMemo(
    () => ({ state, ready, update, replace, run, now, setBlock, finishSession, resetSession, addPractice, chat, setChat }),
    [state, ready, update, replace, run, now, setBlock, finishSession, resetSession, addPractice, chat, setChat],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fora do StoreProvider");
  return s;
}
