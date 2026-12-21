// Escolha das lacunas do exercício de música, conforme a fase.

import type { PhaseId } from "./types";

export interface Token {
  text: string; // como aparece na letra
  word: string; // forma normalizada para conferir ("" quando não é palavra)
}

export interface GapLine {
  tokens: Token[];
  gaps: number[]; // índices de tokens escondidos
}

const STOP = new Set(
  "a an the and or but so of to in on at by for from with as is are was were be been am i you he she it we they me him her us them my your his its our their this that these those do does did not no yes oh ooh yeah la na hey uh".split(" "),
);

/** Palavras curtas e funcionais que só viram lacuna a partir da fase 2. */
const SHORT_OK = new Set("in on at up out off down away back over into to for with from".split(" "));

/** Partículas de phrasal verbs e reduções típicas de música, priorizadas na fase 3. */
const PRIORITY_P3 = new Set("up out off down away back over gonna wanna gotta ain't y'all lemme gimme 'cause cause tryna".split(" "));

export function tokenize(line: string): Token[] {
  return line
    .split(/(\s+)/)
    .filter((s) => s.length > 0)
    .map((text) => ({ text, word: normalize(text) }));
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "")
    .replace(/^'+|'+$/g, "");
}

/** Gerador pseudoaleatório com semente (mulberry32): mesma música e fase, mesmas lacunas. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PER_LINE: Record<PhaseId, number> = { 1: 1, 2: 2, 3: 3 };

function candidate(word: string, phase: PhaseId): boolean {
  if (!word || /^\d+$/.test(word)) return false;
  if (phase === 1) return word.length >= 4 && !STOP.has(word);
  if (phase === 2) return (word.length >= 3 && !STOP.has(word)) || SHORT_OK.has(word);
  return word.length >= 2 && (!STOP.has(word) || SHORT_OK.has(word));
}

/** Cria as lacunas de cada verso. Determinístico para a mesma música e fase. */
export function makeGaps(lines: string[], phase: PhaseId, songId: string): GapLine[] {
  return lines.map((line, li) => {
    const tokens = tokenize(line);
    const next = rng(hash(`${songId}|${phase}|${li}`));
    const idx = tokens.map((t, i) => (candidate(t.word, phase) ? i : -1)).filter((i) => i >= 0);
    const priority = phase === 3 ? idx.filter((i) => PRIORITY_P3.has(tokens[i].word)) : [];
    const rest = idx.filter((i) => !priority.includes(i));
    // embaralha de forma determinística
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    const gaps = [...priority, ...rest].slice(0, PER_LINE[phase]).sort((a, b) => a - b);
    return { tokens, gaps };
  });
}

/** Confere a resposta ignorando maiúsculas, pontuação e apóstrofo curvo. */
export function checkGap(answer: string, expected: string): boolean {
  return normalize(answer) === normalize(expected) && normalize(expected) !== "";
}
