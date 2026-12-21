import { expect, type Page, type Route } from "@playwright/test";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, PUT, OPTIONS" };
const CLIENT_ID = "0123456789abcdef0123456789abcdef";
const TRACK = { id: "trk1", uri: "spotify:track:trk1", name: "Morning Road", duration_ms: 30000, type: "track", artists: [{ name: "The Testers" }], album: { name: "Demo", images: [{ url: "" }] } };
const LRC = ["[00:00.50] I'm gonna pick it up tonight", "[00:02.00] We were walking down the empty road", "[00:03.50] Every morning feels brand new", "[00:05.00] Hold on to the light"].join("\n");
export const LINES = ["I'm gonna pick it up tonight", "We were walking down the empty road", "Every morning feels brand new", "Hold on to the light"];

interface Player {
  playing: boolean;
  basePos: number;
  since: number;
  uri: string | null;
  calls: string[];
}

export async function mockServices(page: Page) {
  const player: Player = { playing: false, basePos: 0, since: Date.now(), uri: null, calls: [] };
  const ai: Record<string, unknown>[] = [];
  const pos = () => player.basePos + (player.playing ? Date.now() - player.since : 0);

  await page.route("https://accounts.spotify.com/**", async (route: Route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    if (url.pathname === "/authorize") {
      const back = `${url.searchParams.get("redirect_uri")}?code=testcode&state=${url.searchParams.get("state")}`;
      return route.fulfill({ status: 302, headers: { location: back } });
    }
    return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify({ access_token: "tok", refresh_token: "ref", expires_in: 3600 }) });
  });

  await page.route("https://api.spotify.com/**", async (route: Route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const url = new URL(req.url());
    const p = url.pathname.replace("/v1", "");
    const json = (body: unknown) => route.fulfill({ status: 200, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(body) });
    const empty = () => route.fulfill({ status: 204, headers: CORS });
    if (p === "/me") return json({ id: "u1", display_name: "Lucas" });
    if (p === "/me/top/tracks") return json({ items: [TRACK] });
    if (p === "/me/tracks") return json({ items: [{ track: TRACK }] });
    if (p === "/me/playlists") return json({ items: [{ id: "pl1", name: "English songs", images: [], items: { total: 1 } }] });
    if (p === "/playlists/pl1/items") return json({ items: [{ item: TRACK }] });
    if (p === "/me/player/currently-playing") {
      if (!player.uri) return empty();
      return json({ is_playing: player.playing, progress_ms: pos(), item: { uri: player.uri } });
    }
    if (p === "/me/player/play") {
      player.calls.push(`play ${req.postData() ?? ""}`);
      const body = req.postData() ? JSON.parse(req.postData()!) : {};
      if (body.uris) player.uri = body.uris[0];
      player.basePos = body.position_ms ?? pos();
      player.since = Date.now();
      player.playing = true;
      return empty();
    }
    if (p === "/me/player/pause") {
      player.calls.push("pause");
      player.basePos = pos();
      player.playing = false;
      return empty();
    }
    if (p === "/me/player/seek") {
      player.calls.push(`seek ${url.searchParams.get("position_ms")}`);
      player.basePos = Number(url.searchParams.get("position_ms"));
      player.since = Date.now();
      return empty();
    }
    return route.fulfill({ status: 404, headers: CORS, body: "{}" });
  });

  await page.route("https://lrclib.net/**", async (route: Route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const url = new URL(route.request().url());
    expect(route.request().headers()["lrclib-client"]).toContain("English-Learn");
    const rec = { id: 77, trackName: "Morning Road", artistName: "The Testers", albumName: "Demo", duration: 30, instrumental: false, plainLyrics: LINES.join("\n"), syncedLyrics: LRC };
    if (url.pathname === "/api/search") return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify([rec]) });
    return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(rec) });
  });

  await page.route("https://api.anthropic.com/**", async (route: Route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    ai.push(route.request().postDataJSON());
    const out = { meaning: "Vou resolver isso hoje à noite.", items: [{ expression: "gonna", kind: "redução", explanation: "Forma falada de going to.", standard: "going to" }] };
    return route.fulfill({
      status: 200,
      headers: { ...CORS, "content-type": "application/json" },
      body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-opus-5-5", content: [{ type: "text", text: JSON.stringify(out) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }),
    });
  });

  return { player, ai };
}

export async function connect(page: Page) {
  await page.goto("/#/config");
  await page.getByLabel("Chave da API da Anthropic").fill("sk-ant-test");
  const card = page.getByTestId("spotify-card");
  await card.getByLabel("Client ID do seu app do Spotify").fill(CLIENT_ID);
  await card.getByRole("button", { name: "Conectar Spotify" }).click();
  await expect(page.getByText("Spotify conectado")).toBeVisible();
}

