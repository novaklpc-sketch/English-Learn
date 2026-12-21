// Cliente do Spotify: login PKCE (sem segredo no app), renovação do acesso e os pedidos que o app usa.
// O acesso fica só neste aparelho (localStorage) e não entra no backup exportado.

import type { Song } from "./types";

const AUTH_URL = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

export const SCOPES = [
  "user-top-read",
  "user-library-read",
  "playlist-read-private",
  "user-read-currently-playing",
  "user-read-playback-state",
  "user-modify-playback-state",
].join(" ");

const TOKEN_KEY = "english-learn-spotify";
const VERIFIER_KEY = "english-learn-spotify-verifier";
const STATE_KEY = "english-learn-spotify-state";
const CLIENT_KEY = "english-learn-spotify-client";

export interface SpotifyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // ms
  clientId: string;
}

export class SpotifyError extends Error {
  constructor(
    message: string,
    public status: number,
    public reason?: string,
    /** segundos sugeridos pelo Spotify antes de tentar de novo (respostas 429) */
    public retryAfter?: number,
  ) {
    super(message);
  }
}

/** Endereço de retorno do login: a própria página do app, sem hash nem query. */
export function redirectUri(loc: Location = window.location): string {
  return `${loc.origin}${loc.pathname}`;
}

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomString(length = 64): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => chars[v % chars.length]).join("");
}

export async function codeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

export function loadTokens(): SpotifyTokens | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as SpotifyTokens) : null;
  } catch {
    return null;
  }
}

function saveTokens(t: SpotifyTokens): void {
  localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
}

export function disconnect(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/** Leva o usuário ao login do Spotify. */
export async function startLogin(clientId: string): Promise<void> {
  const verifier = randomString(64);
  const state = randomString(16);
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);
  sessionStorage.setItem(CLIENT_KEY, clientId);
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri(),
    scope: SCOPES,
    code_challenge_method: "S256",
    code_challenge: await codeChallenge(verifier),
    state,
  });
  window.location.assign(`${AUTH_URL}?${params}`);
}

function tokensFrom(json: { access_token: string; refresh_token?: string; expires_in: number }, clientId: string, previousRefresh = ""): SpotifyTokens {
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? previousRefresh,
    expiresAt: Date.now() + (json.expires_in - 60) * 1000,
    clientId,
  };
}

/**
 * Se a página voltou do login do Spotify (?code=...&state=...), troca o código pelo acesso.
 * Retorna "connected", "error: ..." ou null quando a página não veio do login.
 */
export async function handleLoginRedirect(loc: Location = window.location): Promise<string | null> {
  const params = new URLSearchParams(loc.search);
  const code = params.get("code");
  const error = params.get("error");
  if (!code && !error) return null;
  const clean = () => window.history.replaceState(null, "", `${loc.pathname}#/musica?tab=spotify`);
  if (error) {
    clean();
    return error === "access_denied" ? "error: Você não autorizou o acesso ao Spotify." : `error: Spotify recusou o login (${error}).`;
  }
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  const expected = sessionStorage.getItem(STATE_KEY);
  const clientId = sessionStorage.getItem(CLIENT_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(CLIENT_KEY);
  clean();
  if (!verifier || !clientId || params.get("state") !== expected) {
    return "error: O login do Spotify não confere com o pedido. Tente conectar de novo.";
  }
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: "authorization_code",
      code: code!,
      redirect_uri: redirectUri(loc),
      code_verifier: verifier,
    }),
  });
  const json = await response.json();
  if (!response.ok || !json.access_token) {
    return `error: ${json.error_description ?? "Não foi possível concluir o login no Spotify."}`;
  }
  saveTokens(tokensFrom(json, clientId));
  return "connected";
}

async function refresh(t: SpotifyTokens): Promise<SpotifyTokens> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: t.refreshToken, client_id: t.clientId }),
  });
  const json = await response.json();
  if (!response.ok || !json.access_token) {
    disconnect();
    throw new SpotifyError("O acesso ao Spotify expirou. Conecte de novo em Configurações.", 401);
  }
  const next = tokensFrom(json, t.clientId, t.refreshToken);
  saveTokens(next);
  return next;
}

// Uma renovação por vez: o Spotify troca o código de renovação a cada uso, então
// dois pedidos simultâneos com o mesmo código fariam o segundo falhar e desconectar.
let refreshing: Promise<SpotifyTokens> | null = null;

function refreshOnce(t: SpotifyTokens): Promise<SpotifyTokens> {
  if (!refreshing) {
    refreshing = refresh(t).finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function accessToken(): Promise<string> {
  if (refreshing) return (await refreshing).accessToken;
  let t = loadTokens();
  if (!t) throw new SpotifyError("Conecte o Spotify em Configurações.", 401);
  if (Date.now() >= t.expiresAt) t = await refreshOnce(t);
  return t.accessToken;
}

const MESSAGES: Record<number, string> = {
  401: "O acesso ao Spotify expirou. Conecte de novo em Configurações.",
  403: "O Spotify recusou o pedido. Confira se a sua conta está na lista de usuários do app no painel do Spotify.",
  404: "Nenhum aparelho com o Spotify ativo. Abra o app do Spotify, toque qualquer música e volte aqui.",
  429: "Muitos pedidos ao Spotify. Espere um pouco e tente de novo.",
};

/** Pedido à Web API com renovação automática do acesso. Retorna null em 202/204. */
export async function api<T>(path: string, init: RequestInit = {}, retried = false): Promise<T | null> {
  const token = await accessToken();
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
  });
  if (response.status === 401 && !retried) {
    const t = loadTokens();
    if (t) {
      // outro pedido pode já ter renovado o acesso enquanto este estava a caminho
      if (t.accessToken === token) await refreshOnce(t);
      return api<T>(path, init, true);
    }
  }
  if (response.status === 204 || response.status === 202) return null;
  if (!response.ok) {
    let reason: string | undefined;
    try {
      const body = await response.json();
      reason = body?.error?.reason ?? body?.error?.message;
    } catch {
      // corpo vazio
    }
    const retryAfter = Number(response.headers.get("retry-after")) || undefined;
    throw new SpotifyError(MESSAGES[response.status] ?? `Erro do Spotify (${response.status}).`, response.status, reason, retryAfter);
  }
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : null;
}

// ---------- Dados ----------

interface ApiTrack {
  id: string;
  uri: string;
  name: string;
  duration_ms: number;
  artists?: { name: string }[];
  album?: { name: string; images?: { url: string; width?: number }[] };
  type?: string;
}

export function toSong(t: ApiTrack): Song {
  const images = t.album?.images ?? [];
  return {
    id: `sp:${t.id}`,
    spotifyUri: t.uri,
    title: t.name,
    artist: (t.artists ?? []).map((a) => a.name).join(", "),
    album: t.album?.name ?? "",
    durationSec: Math.round(t.duration_ms / 1000),
    image: images[images.length - 1]?.url ?? images[0]?.url ?? "",
    source: "spotify",
  };
}

function tracks(list: (ApiTrack | null | undefined)[]): Song[] {
  return list.filter((t): t is ApiTrack => !!t && (t.type ?? "track") === "track" && !!t.id).map(toSong);
}

export async function getProfile(): Promise<{ id: string; display_name: string | null }> {
  return (await api<{ id: string; display_name: string | null }>("/me"))!;
}

export async function topTracks(range: "short_term" | "medium_term"): Promise<Song[]> {
  const r = await api<{ items: ApiTrack[] }>(`/me/top/tracks?time_range=${range}&limit=50`);
  return tracks(r?.items ?? []);
}

export async function savedTracks(): Promise<Song[]> {
  const r = await api<{ items: { track: ApiTrack }[] }>("/me/tracks?limit=50");
  return tracks((r?.items ?? []).map((i) => i.track));
}

export interface PlaylistSummary {
  id: string;
  name: string;
  image: string;
  total: number;
}

export async function myPlaylists(): Promise<PlaylistSummary[]> {
  const r = await api<{ items: { id: string; name: string; images?: { url: string }[] | null; items?: { total: number }; tracks?: { total: number } }[] }>("/me/playlists?limit=50");
  return (r?.items ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    image: p.images?.[p.images.length - 1]?.url ?? "",
    total: p.items?.total ?? p.tracks?.total ?? 0,
  }));
}

/** Itens de uma playlist sua. Desde fevereiro de 2026 o campo se chama "item" (antes "track"). */
export async function playlistItems(id: string): Promise<Song[]> {
  const r = await api<{ items: { item?: ApiTrack | null; track?: ApiTrack | null }[] }>(`/playlists/${encodeURIComponent(id)}/items?limit=50`);
  return tracks((r?.items ?? []).map((i) => i.item ?? i.track));
}

export async function searchTracks(q: string): Promise<Song[]> {
  const r = await api<{ tracks: { items: ApiTrack[] } }>(`/search?type=track&limit=10&q=${encodeURIComponent(q)}`);
  return tracks(r?.tracks.items ?? []);
}

// ---------- Player ----------

export interface Playback {
  isPlaying: boolean;
  progressMs: number;
  trackUri: string | null;
  fetchedAt: number;
}

export async function currentPlayback(): Promise<Playback | null> {
  const r = await api<{ is_playing: boolean; progress_ms: number | null; item: { uri: string } | null }>("/me/player/currently-playing");
  if (!r) return null;
  return { isPlaying: r.is_playing, progressMs: r.progress_ms ?? 0, trackUri: r.item?.uri ?? null, fetchedAt: Date.now() };
}

async function withDevice(path: string, init: RequestInit): Promise<void> {
  try {
    await api(path, init);
  } catch (e) {
    if (!(e instanceof SpotifyError) || e.status !== 404) throw e;
    // Sem aparelho ativo: tenta o primeiro aparelho disponível.
    const devices = await api<{ devices: { id: string | null; is_restricted: boolean }[] }>("/me/player/devices");
    const device = devices?.devices.find((d) => d.id && !d.is_restricted);
    if (!device?.id) throw e;
    const sep = path.includes("?") ? "&" : "?";
    await api(`${path}${sep}device_id=${encodeURIComponent(device.id)}`, init);
  }
}

export function playTrack(uri: string, positionMs = 0): Promise<void> {
  return withDevice("/me/player/play", { method: "PUT", body: JSON.stringify({ uris: [uri], position_ms: Math.max(0, Math.round(positionMs)) }) });
}

export function resume(): Promise<void> {
  return withDevice("/me/player/play", { method: "PUT" });
}

export async function pause(): Promise<void> {
  await api("/me/player/pause", { method: "PUT" });
}

export async function seek(positionMs: number): Promise<void> {
  await api(`/me/player/seek?position_ms=${Math.max(0, Math.round(positionMs))}`, { method: "PUT" });
}
