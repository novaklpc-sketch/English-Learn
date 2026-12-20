import { describe, expect, it } from "vitest";
import { dueCards, newCard, review } from "../src/lib/srs";

describe("revisão espaçada", () => {
  it("o cartão criado hoje volta no dia seguinte", () => {
    const c = newCard("I have 30 years", "I'm 30 years old", "", "2026-12-19");
    expect(c.due).toBe("2026-12-20");
    expect(dueCards([c], "2026-12-19")).toHaveLength(0);
    expect(dueCards([c], "2026-12-20")).toHaveLength(1);
  });

  it("'bom' duas vezes seguidas aumenta o intervalo", () => {
    let c = newCard("a", "b", "", "2026-12-19");
    c = review(c, "good", "2026-12-20");
    const first = c.interval;
    c = review(c, "good", c.due);
    expect(c.interval).toBeGreaterThan(first);
    const second = c.interval;
    c = review(c, "good", c.due);
    expect(c.interval).toBeGreaterThan(second);
  });

  it("'de novo' traz o cartão para hoje e zera a sequência", () => {
    let c = newCard("a", "b", "", "2026-12-19");
    c = review(c, "good", "2026-12-20");
    c = review(c, "again", "2026-12-21");
    expect(c.due).toBe("2026-12-21");
    expect(c.reps).toBe(0);
    expect(c.lapses).toBe(1);
  });

  it("'fácil' dá intervalo maior que 'bom'", () => {
    const base = review(newCard("a", "b", "", "2026-12-19"), "good", "2026-12-20");
    expect(review(base, "easy", "2026-12-21").interval).toBeGreaterThan(review(base, "good", "2026-12-21").interval);
  });

  it("a facilidade não cai abaixo de 1.3", () => {
    let c = newCard("a", "b");
    for (let i = 0; i < 20; i++) c = review(c, "again");
    expect(c.ease).toBeGreaterThanOrEqual(1.3);
  });
});
