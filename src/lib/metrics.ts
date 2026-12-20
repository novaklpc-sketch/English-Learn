import { normalizeWords } from "./compare";

export const LONG_PAUSE_MS = 3000;

/**
 * Métricas do monólogo.
 * @param transcript texto transcrito
 * @param durationSec duração da gravação em segundos
 * @param speechTimes instantes (ms) em que o reconhecimento de fala recebeu resultados.
 *   Um intervalo maior que 3 s entre dois instantes conta como pausa longa.
 *   É uma aproximação: o navegador não informa o início e o fim exatos de cada palavra.
 */
export function monologueMetrics(transcript: string, durationSec: number, speechTimes: number[]) {
  const words = normalizeWords(transcript).length;
  const wpm = durationSec > 0 ? Math.round((words / durationSec) * 60) : 0;
  let longPauses = 0;
  const sorted = [...speechTimes].sort((x, y) => x - y);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] > LONG_PAUSE_MS) longPauses++;
  }
  return { words, wpm, longPauses };
}
