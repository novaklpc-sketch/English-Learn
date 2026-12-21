// Sessão do dia: cronômetro por etapa, medido com horários (funciona mesmo com o app em segundo plano)
// e guardado no aparelho para sobreviver ao app ser fechado.

import { today } from "./dates";
import type { SessionLog } from "./types";

export const BLOCK_IDS = ["input", "conversa", "pronuncia", "revisao", "caderno"] as const;
export type BlockId = (typeof BLOCK_IDS)[number];
export type BlockStatus = "pending" | "running" | "paused" | "done" | "skipped";

export interface SessionRun {
  date: string;
  status: Record<BlockId, BlockStatus>;
  /** segundos acumulados, sem contar o trecho em andamento */
  elapsed: Record<BlockId, number>;
  runningId: BlockId | null;
  runningSince: number | null; // ms
  finished: boolean;
}

const KEY = "english-learn-session";

export function newRun(date = today()): SessionRun {
  const status = {} as Record<BlockId, BlockStatus>;
  const elapsed = {} as Record<BlockId, number>;
  for (const id of BLOCK_IDS) {
    status[id] = "pending";
    elapsed[id] = 0;
  }
  return { date, status, elapsed, runningId: null, runningSince: null, finished: false };
}

export function elapsedOf(run: SessionRun, id: BlockId, now = Date.now()): number {
  const live = run.runningId === id && run.runningSince !== null ? Math.max(0, (now - run.runningSince) / 1000) : 0;
  return Math.floor(run.elapsed[id] + live);
}

export function totalElapsed(run: SessionRun, now = Date.now()): number {
  return BLOCK_IDS.reduce((a, id) => a + elapsedOf(run, id, now), 0);
}

/** Fecha o trecho em andamento, somando o tempo ao bloco. */
function settle(run: SessionRun, now: number): SessionRun {
  if (run.runningId === null || run.runningSince === null) return run;
  const id = run.runningId;
  return {
    ...run,
    elapsed: { ...run.elapsed, [id]: run.elapsed[id] + Math.max(0, (now - run.runningSince) / 1000) },
    runningId: null,
    runningSince: null,
  };
}

export function setBlock(run: SessionRun, id: BlockId, status: BlockStatus, now = Date.now()): SessionRun {
  if (run.finished) return run;
  let next = settle(run, now);
  const st = { ...next.status };
  if (status === "running") {
    for (const b of BLOCK_IDS) if (st[b] === "running") st[b] = "paused";
    next = { ...next, runningId: id, runningSince: now };
  }
  st[id] = status;
  return { ...next, status: st };
}

export function addPractice(run: SessionRun, id: BlockId, seconds: number): SessionRun {
  if (run.finished || seconds <= 0) return run;
  const status = { ...run.status };
  if (status[id] === "pending") status[id] = "paused";
  return { ...run, status, elapsed: { ...run.elapsed, [id]: run.elapsed[id] + seconds } };
}

/** Conclui a sessão e devolve o registro para o histórico. */
export function finish(run: SessionRun, now = Date.now()): { run: SessionRun; log: SessionLog } {
  const settled = settle(run, now);
  const status = { ...settled.status };
  for (const id of BLOCK_IDS) if (status[id] === "running" || status[id] === "paused") status[id] = "done";
  const seconds = BLOCK_IDS.reduce((a, id) => a + settled.elapsed[id], 0);
  const blocksDone = BLOCK_IDS.filter((id) => status[id] === "done");
  return {
    run: { ...settled, status, finished: true },
    log: { date: settled.date, minutes: Math.max(1, Math.round(seconds / 60)), blocksDone },
  };
}

/**
 * Retoma a sessão guardada. Se ela for de outro dia, começa uma nova e, quando a antiga
 * teve prática e não foi concluída, devolve o registro dela para não perder o dia de estudo.
 */
export function restore(saved: SessionRun | null, date = today(), now = Date.now()): { run: SessionRun; carry: SessionLog | null } {
  if (!saved || !saved.status || !saved.elapsed) return { run: newRun(date), carry: null };
  const normalized: SessionRun = { ...newRun(saved.date), ...saved, status: { ...newRun().status, ...saved.status }, elapsed: { ...newRun().elapsed, ...saved.elapsed } };
  if (normalized.date === date) return { run: normalized, carry: null };
  const had = totalElapsed(normalized, now) > 0;
  if (!normalized.finished && had) {
    // o trecho em andamento só conta até o fim daquele dia (no máximo 3 horas)
    const capped = normalized.runningSince !== null ? { ...normalized, runningSince: Math.max(normalized.runningSince, now - 3 * 3600_000) } : normalized;
    const endOfThatDay = new Date(`${normalized.date}T23:59:59`).getTime();
    return { run: newRun(date), carry: finish(capped, Math.min(now, endOfThatDay)).log };
  }
  return { run: newRun(date), carry: null };
}

export function loadRun(): SessionRun | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SessionRun) : null;
  } catch {
    return null;
  }
}

export function saveRun(run: SessionRun): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // armazenamento cheio ou bloqueado: a sessão vale só enquanto o app estiver aberto
  }
}
