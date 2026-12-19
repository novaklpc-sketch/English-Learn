import { describe, expect, it } from "vitest";
import { PHASES, TASKS, tasksForPhase } from "../src/data/tasks";
import { SOUNDS } from "../src/data/sounds";
import { advanceTrack, defaultState, efsetToCefr, exportJson, importJson, lowerLevel, phaseForLevel } from "../src/lib/state";
import { newCard } from "../src/lib/srs";
import { minutesPerWeek, streak } from "../src/lib/progress";

describe("conteúdo", () => {
  it("as três fases têm todas as tarefas do plano", () => {
    expect(PHASES.map((p) => p.id)).toEqual([1, 2, 3]);
    expect(tasksForPhase(1)).toHaveLength(12);
    expect(tasksForPhase(2)).toHaveLength(14);
    expect(tasksForPhase(3)).toHaveLength(11);
  });

  it("cada tarefa tem cenário, papel e 10 expressões", () => {
    for (const t of TASKS) {
      expect(t.scenario.length).toBeGreaterThan(20);
      expect(t.aiRole.length).toBeGreaterThan(5);
      expect(t.expressions).toHaveLength(10);
    }
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length);
  });

  it("os 7 sons têm pelo menos 10 palavras e 3 frases", () => {
    expect(SOUNDS).toHaveLength(7);
    for (const s of SOUNDS) {
      expect(s.words.length).toBeGreaterThanOrEqual(10);
      expect(s.sentences.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("diagnóstico e trilha", () => {
  it("o nível de entrada é o menor dos dois", () => {
    expect(lowerLevel("B2", "A2")).toBe("A2");
    expect(lowerLevel("B1", "C1")).toBe("B1");
  });

  it("nível define a fase", () => {
    expect(phaseForLevel("A1")).toBe(1);
    expect(phaseForLevel("A2")).toBe(1);
    expect(phaseForLevel("B1")).toBe(2);
    expect(phaseForLevel("B2")).toBe(3);
    expect(phaseForLevel("C1")).toBe(3);
  });

  it("nota do EF SET vira nível CEFR", () => {
    expect(efsetToCefr(25)).toBe("A1");
    expect(efsetToCefr(35)).toBe("A2");
    expect(efsetToCefr(45)).toBe("B1");
    expect(efsetToCefr(55)).toBe("B2");
    expect(efsetToCefr(65)).toBe("C1");
    expect(efsetToCefr(80)).toBe("C2");
  });

  it("a tarefa avança a cada 7 dias e recomeça depois da última", () => {
    const t = { phase: 1 as const, taskIndex: 0, taskStartedAt: "2026-12-01" };
    expect(advanceTrack(t, "2026-12-07").taskIndex).toBe(0);
    const a = advanceTrack(t, "2026-12-08");
    expect(a.taskIndex).toBe(1);
    expect(a.taskStartedAt).toBe("2026-12-08");
    expect(advanceTrack({ ...t, taskIndex: 11 }, "2026-12-08").taskIndex).toBe(0);
  });
});

describe("dados", () => {
  it("exportar e importar devolve o mesmo estado, sem levar a chave no arquivo", () => {
    const s = defaultState("2026-12-19");
    s.settings.apiKey = "sk-ant-secret";
    s.cards.push(newCard("a", "b", "", "2026-12-19"));
    s.sessions.push({ date: "2026-12-19", minutes: 42, blocksDone: ["conversa"] });
    const json = exportJson(s);
    expect(json).not.toContain("sk-ant-secret");
    const restored = importJson(json, s);
    expect(restored).toEqual(s);
  });

  it("recusa arquivo que não é backup", () => {
    expect(() => importJson('{"foo":1}', defaultState())).toThrow();
  });
});

describe("progresso", () => {
  it("conta dias seguidos até hoje ou ontem", () => {
    const sessions = ["2026-12-16", "2026-12-17", "2026-12-18"].map((date) => ({ date, minutes: 60, blocksDone: [] }));
    expect(streak(sessions, "2026-12-18")).toBe(3);
    expect(streak(sessions, "2026-12-19")).toBe(3);
    expect(streak(sessions, "2026-12-20")).toBe(0);
  });

  it("soma minutos das últimas 8 semanas", () => {
    const sessions = [
      { date: "2026-12-14", minutes: 30, blocksDone: [] },
      { date: "2026-12-16", minutes: 45, blocksDone: [] },
      { date: "2026-10-01", minutes: 99, blocksDone: [] },
    ];
    const w = minutesPerWeek(sessions, "2026-12-19");
    expect(w).toHaveLength(8);
    expect(w[7]).toEqual({ week: "2026-12-14", value: 75 });
    expect(w.reduce((a, b) => a + b.value, 0)).toBe(75);
  });
});
