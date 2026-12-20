import { addDays, today, uid } from "./dates";
import type { Card, Grade } from "./types";

const MIN_EASE = 1.3;

export function newCard(front: string, back: string, note = "", now = today()): Card {
  return {
    id: uid(),
    front,
    back,
    note,
    createdAt: now,
    due: addDays(now, 1), // o cartão criado hoje volta amanhã
    interval: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
  };
}

/**
 * Agenda a próxima revisão (variação simplificada do SM-2).
 * - again: volta hoje mesmo e zera a sequência
 * - hard: intervalo cresce pouco
 * - good: 1 dia, depois 3 dias, depois intervalo x facilidade
 * - easy: como good, com bônus
 */
export function review(card: Card, grade: Grade, now = today()): Card {
  let { interval, ease, reps, lapses } = card;

  if (grade === "again") {
    return {
      ...card,
      interval: 0,
      reps: 0,
      lapses: lapses + 1,
      ease: Math.max(MIN_EASE, ease - 0.2),
      due: now,
    };
  }

  if (grade === "hard") {
    interval = Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(MIN_EASE, ease - 0.15);
    reps += 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 3;
    else interval = Math.round(interval * ease);
    if (grade === "easy") {
      interval = Math.max(interval + 1, Math.round(interval * 1.3));
      ease += 0.15;
    }
    reps += 1;
  }

  return { ...card, interval, ease, reps, lapses, due: addDays(now, interval) };
}

export function dueCards(cards: Card[], now = today()): Card[] {
  return cards.filter((c) => c.due <= now).sort((a, b) => a.due.localeCompare(b.due));
}
