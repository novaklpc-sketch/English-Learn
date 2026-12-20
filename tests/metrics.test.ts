import { describe, expect, it } from "vitest";
import { monologueMetrics } from "../src/lib/metrics";

describe("métricas do monólogo", () => {
  it("calcula palavras por minuto", () => {
    const text = Array.from({ length: 300 }, () => "word").join(" ");
    expect(monologueMetrics(text, 180, []).wpm).toBe(100);
  });

  it("conta só silêncios maiores que 3 segundos", () => {
    const times = [0, 1000, 2500, 6000, 6500, 10000, 13000];
    // intervalos: 1000, 1500, 3500*, 500, 3500*, 3000 (não conta)
    expect(monologueMetrics("a b c", 13, times).longPauses).toBe(2);
  });

  it("duração zero não quebra", () => {
    expect(monologueMetrics("hello", 0, []).wpm).toBe(0);
  });
});
