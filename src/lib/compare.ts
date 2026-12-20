export interface WordDiff {
  word: string;
  status: "ok" | "missing" | "extra";
}

export function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Compara o texto esperado com a transcrição, palavra a palavra (LCS).
 * Retorna a sequência com as palavras esperadas (ok ou missing) e as extras ditas.
 */
export function compareWords(expected: string, spoken: string): { diff: WordDiff[]; score: number } {
  const a = normalizeWords(expected);
  const b = normalizeWords(spoken);
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const diff: WordDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      diff.push({ word: a[i], status: "ok" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({ word: a[i], status: "missing" });
      i++;
    } else {
      diff.push({ word: b[j], status: "extra" });
      j++;
    }
  }
  while (i < a.length) diff.push({ word: a[i++], status: "missing" });
  while (j < b.length) diff.push({ word: b[j++], status: "extra" });
  const score = a.length === 0 ? 0 : dp[0][0] / a.length;
  return { diff, score };
}

/** Considera a autocorreção certa quando bate com a forma correta, ignorando pontuação e caixa. */
export function sameSentence(a: string, b: string): boolean {
  return normalizeWords(a).join(" ") === normalizeWords(b).join(" ");
}
