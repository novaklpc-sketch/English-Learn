import { describe, expect, it } from "vitest";
import { compareWords, sameSentence } from "../src/lib/compare";

describe("comparação de transcrição", () => {
  it("frase idêntica tem 100% e nenhuma palavra faltando", () => {
    const r = compareWords("I think there are three things.", "i think there are three things");
    expect(r.score).toBe(1);
    expect(r.diff.every((d) => d.status === "ok")).toBe(true);
  });

  it("destaca a palavra trocada", () => {
    const r = compareWords("I think there are three things", "I think there are tree things");
    expect(r.diff.filter((d) => d.status === "missing").map((d) => d.word)).toEqual(["three"]);
    expect(r.diff.filter((d) => d.status === "extra").map((d) => d.word)).toEqual(["tree"]);
    expect(r.score).toBeCloseTo(5 / 6);
  });

  it("transcrição vazia marca tudo como faltando", () => {
    const r = compareWords("big job", "");
    expect(r.score).toBe(0);
    expect(r.diff.map((d) => d.status)).toEqual(["missing", "missing"]);
  });

  it("autocorreção ignora pontuação e maiúsculas", () => {
    expect(sameSentence("I'm 30 years old.", "i'm 30 years old")).toBe(true);
    expect(sameSentence("I have 30 years", "I'm 30 years old")).toBe(false);
  });
});
