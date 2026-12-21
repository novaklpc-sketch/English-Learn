import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("bug: acesso ao Spotify renovado duas vezes ao mesmo tempo", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("dois pedidos com o acesso vencido fazem uma renovação só e não desconectam", async () => {
    store.set("english-learn-spotify", JSON.stringify({ accessToken: "old", refreshToken: "r1", expiresAt: Date.now() - 1000, clientId: "c" }));
    let refreshes = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (String(url).includes("/api/token")) {
          refreshes++;
          // o Spotify troca o código de renovação: o r1 só vale uma vez
          const ok = String(init?.body).includes("refresh_token=r1") && refreshes === 1;
          await new Promise((r) => setTimeout(r, 20));
          return ok
            ? new Response(JSON.stringify({ access_token: "new", refresh_token: "r2", expires_in: 3600 }), { status: 200 })
            : new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 });
        }
        return new Response(JSON.stringify({ id: "u", display_name: "U", items: [] }), { status: 200 });
      }),
    );
    const { getProfile, topTracks, loadTokens } = await import("../src/lib/spotify");
    await Promise.all([getProfile(), topTracks("short_term")]);
    expect(refreshes).toBe(1);
    expect(loadTokens()?.refreshToken).toBe("r2");
  });
});

describe("sessão do dia com horários", () => {
  it("conta o tempo pelo relógio, mesmo sem a tela atualizar (app em segundo plano)", async () => {
    const s = await import("../src/lib/session");
    let r = s.newRun("2026-12-21");
    r = s.setBlock(r, "conversa", "running", 1_000_000);
    // 10 minutos depois, sem nenhuma atualização no meio
    expect(s.elapsedOf(r, "conversa", 1_000_000 + 600_000)).toBe(600);
    r = s.setBlock(r, "conversa", "paused", 1_000_000 + 600_000);
    expect(s.elapsedOf(r, "conversa", 9_999_999_999)).toBe(600);
  });

  it("iniciar outra etapa pausa a anterior e guarda o tempo dela", async () => {
    const s = await import("../src/lib/session");
    let r = s.setBlock(s.newRun("2026-12-21"), "input", "running", 0);
    r = s.setBlock(r, "conversa", "running", 120_000);
    expect(r.status.input).toBe("paused");
    expect(s.elapsedOf(r, "input", 999_999)).toBe(120);
    expect(s.elapsedOf(r, "conversa", 180_000)).toBe(60);
  });

  it("concluir soma tudo e registra os minutos", async () => {
    const s = await import("../src/lib/session");
    let r = s.setBlock(s.newRun("2026-12-21"), "conversa", "running", 0);
    r = s.addPractice(r, "input", 300);
    const { run, log } = s.finish(r, 900_000);
    expect(log).toEqual({ date: "2026-12-21", minutes: 20, blocksDone: ["input", "conversa"] });
    expect(run.finished).toBe(true);
  });

  it("no dia seguinte, começa nova sessão e guarda a de ontem que não foi concluída", async () => {
    const s = await import("../src/lib/session");
    const ontem = s.addPractice(s.newRun("2026-12-20"), "input", 1200);
    const { run, carry } = s.restore(ontem, "2026-12-21", Date.now());
    expect(run.date).toBe("2026-12-21");
    expect(run.elapsed.input).toBe(0);
    expect(carry).toEqual({ date: "2026-12-20", minutes: 20, blocksDone: ["input"] });
    expect(s.restore(s.newRun("2026-12-20"), "2026-12-21").carry).toBeNull();
  });
});
