import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bestMatch, lineAt, lineEnd, parseLrc, parsePlain, toLyrics } from "../src/lib/lyrics";
import { checkGap, makeGaps, normalize, tokenize } from "../src/lib/gaps";
import { codeChallenge, toSong } from "../src/lib/spotify";

describe("letras sincronizadas (LRC)", () => {
  const lrc = "[ar: Artista]\n[00:12.34] First line\n[00:15.00] Second line\n\n[01:02.5] Third line\n[01:05.00]\n";

  it("lê o tempo de cada verso e ignora metadados e versos vazios", () => {
    const lines = parseLrc(lrc);
    expect(lines.map((l) => l.text)).toEqual(["First line", "Second line", "Third line"]);
    expect(lines[0].time).toBeCloseTo(12.34);
    expect(lines[2].time).toBeCloseTo(62.5);
  });

  it("aceita vários tempos no mesmo verso (refrão repetido)", () => {
    const lines = parseLrc("[00:10.00][00:30.00] Chorus\n[00:20.00] Verse");
    expect(lines.map((l) => `${l.time}:${l.text}`)).toEqual(["10:Chorus", "20:Verse", "30:Chorus"]);
  });

  it("acha o verso que está tocando e o fim de cada verso", () => {
    const lines = parseLrc(lrc);
    expect(lineAt(lines, 5)).toBe(-1);
    expect(lineAt(lines, 12.5)).toBe(0);
    expect(lineAt(lines, 15.2)).toBe(1);
    expect(lineAt(lines, 200)).toBe(2);
    expect(lineEnd(lines, 0)).toBe(15);
    expect(lineEnd(lines, 2)).toBeCloseTo(68.5);
  });

  it("o destaque acompanha a música com diferença de até 1 segundo", () => {
    const lines = parseLrc(lrc);
    const real = (t: number) => (t < 12.34 ? -1 : t < 15 ? 0 : t < 62.5 ? 1 : 2);
    // a cada 0,1 s, o verso calculado é o verso real neste instante ou até 1 s depois
    for (let t = 10; t < 70; t += 0.1) {
      expect([real(t), real(t + 1)]).toContain(lineAt(lines, t));
    }
  });

  it("letra sem tempo vira versos sem destaque", () => {
    expect(parsePlain("A\n\n B \n")).toEqual([
      { time: null, text: "A" },
      { time: null, text: "B" },
    ]);
    expect(lineAt(parsePlain("A\nB"), 10)).toBe(-1);
  });

  it("prefere a letra sincronizada e reconhece música instrumental", () => {
    const base = { id: 1, trackName: "T", artistName: "A", albumName: "", duration: 200 };
    expect(toLyrics({ ...base, instrumental: false, plainLyrics: "x", syncedLyrics: "[00:01.00] x" }).synced).toBe(true);
    expect(toLyrics({ ...base, instrumental: false, plainLyrics: "x\ny", syncedLyrics: null }).lines).toHaveLength(2);
    expect(toLyrics({ ...base, instrumental: true, plainLyrics: null, syncedLyrics: null }).instrumental).toBe(true);
  });

  it("na busca, escolhe a letra sincronizada com duração mais próxima", () => {
    const r = (id: number, duration: number, synced: boolean) => ({ id, trackName: "", artistName: "", albumName: "", duration, instrumental: false, plainLyrics: "x", syncedLyrics: synced ? "[00:01.00] x" : null });
    expect(bestMatch([r(1, 200, false), r(2, 230, true), r(3, 205, true)], 201)!.id).toBe(3);
    expect(bestMatch([], 200)).toBeNull();
  });
});

describe("lacunas", () => {
  const lines = ["I'm gonna pick it up tonight", "We were walking down the empty road", "Oh yeah"];

  it("a mesma música e fase geram sempre as mesmas lacunas", () => {
    expect(makeGaps(lines, 2, "sp:abc")).toEqual(makeGaps(lines, 2, "sp:abc"));
  });

  it("a quantidade de lacunas por verso cresce com a fase", () => {
    const count = (p: 1 | 2 | 3) => makeGaps(lines, p, "sp:abc").map((l) => l.gaps.length);
    expect(count(1)).toEqual([1, 1, 0]);
    expect(count(2)).toEqual([2, 2, 0]);
    expect(count(3)).toEqual([3, 3, 0]);
  });

  it("na fase 1 só esconde palavras de conteúdo com 4 letras ou mais", () => {
    for (const l of makeGaps(lines, 1, "sp:x")) for (const g of l.gaps) expect(l.tokens[g].word.length).toBeGreaterThanOrEqual(4);
  });

  it("na fase 3 prioriza reduções e partículas de phrasal verb", () => {
    const [first, second] = makeGaps(lines, 3, "sp:x");
    const hidden = first.gaps.map((g) => first.tokens[g].word);
    expect(hidden).toContain("gonna");
    expect(hidden).toContain("up");
    expect(second.gaps.map((g) => second.tokens[g].word)).toContain("down");
  });

  it("confere ignorando maiúsculas, pontuação e apóstrofo curvo", () => {
    expect(checkGap("Tonight", "tonight,")).toBe(true);
    expect(checkGap("i’m", "I'm")).toBe(true);
    expect(checkGap("tonite", "tonight")).toBe(false);
    expect(checkGap("", "")).toBe(false);
    expect(normalize("(road!)")).toBe("road");
    expect(tokenize("a  b").map((t) => t.text)).toEqual(["a", "  ", "b"]);
  });
});

describe("Spotify", () => {
  it("gera o desafio PKCE do exemplo oficial (RFC 7636)", async () => {
    expect(await codeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("converte a faixa do Spotify em música do app", () => {
    const s = toSong({
      id: "4uLU6hMCjMI75M1A2tKUQC",
      uri: "spotify:track:4uLU6hMCjMI75M1A2tKUQC",
      name: "Song",
      duration_ms: 213573,
      artists: [{ name: "A" }, { name: "B" }],
      album: { name: "Album", images: [{ url: "big" }, { url: "small" }] },
    });
    expect(s).toMatchObject({ id: "sp:4uLU6hMCjMI75M1A2tKUQC", artist: "A, B", durationSec: 214, image: "small", source: "spotify" });
  });

  describe("acesso", () => {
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

    it("renova o acesso vencido antes do pedido e guarda o novo", async () => {
      store.set("english-learn-spotify", JSON.stringify({ accessToken: "old", refreshToken: "r1", expiresAt: Date.now() - 1000, clientId: "c" }));
      const calls: string[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string, init?: RequestInit) => {
          calls.push(String(url));
          if (String(url).includes("/api/token")) {
            expect(String(init?.body)).toContain("grant_type=refresh_token");
            return new Response(JSON.stringify({ access_token: "new", refresh_token: "r2", expires_in: 3600 }), { status: 200 });
          }
          expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer new");
          return new Response(JSON.stringify({ id: "u1", display_name: "Lu" }), { status: 200 });
        }),
      );
      const { getProfile } = await import("../src/lib/spotify");
      expect((await getProfile()).display_name).toBe("Lu");
      expect(calls[0]).toContain("accounts.spotify.com/api/token");
      expect(JSON.parse(store.get("english-learn-spotify")!).refreshToken).toBe("r2");
    });

    it("lê itens de playlist no formato novo (item) e no antigo (track)", async () => {
      store.set("english-learn-spotify", JSON.stringify({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3600_000, clientId: "c" }));
      const t = (id: string) => ({ id, uri: `spotify:track:${id}`, name: id, duration_ms: 1000, type: "track" });
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ items: [{ item: t("x") }, { track: t("y") }, { item: null }] }), { status: 200 })));
      const { playlistItems } = await import("../src/lib/spotify");
      expect((await playlistItems("p1")).map((s) => s.id)).toEqual(["sp:x", "sp:y"]);
    });

    it("sem aparelho ativo, explica como abrir o Spotify", async () => {
      store.set("english-learn-spotify", JSON.stringify({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3600_000, clientId: "c" }));
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) =>
          String(url).includes("/devices")
            ? new Response(JSON.stringify({ devices: [] }), { status: 200 })
            : new Response(JSON.stringify({ error: { status: 404, reason: "NO_ACTIVE_DEVICE" } }), { status: 404 }),
        ),
      );
      const { playTrack } = await import("../src/lib/spotify");
      await expect(playTrack("spotify:track:x")).rejects.toThrow(/Abra o app do Spotify/);
    });
  });
});
