// Letras do LRCLIB (https://lrclib.net), buscadas na hora e guardadas só neste aparelho.

import { get, set } from "idb-keyval";
import type { Song } from "./types";

const BASE = "https://lrclib.net/api";
const CLIENT = "English-Learn v0.4 (https://github.com/novaklpc-sketch/English-Learn)";

export interface LyricLine {
  time: number | null; // segundos desde o início; null quando a letra não tem tempo
  text: string;
}

export interface Lyrics {
  synced: boolean;
  instrumental: boolean;
  lines: LyricLine[];
  source: { id: number; trackName: string; artistName: string; duration: number };
}

interface LrclibRecord {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

/** Lê o formato LRC: "[01:23.45] texto". Ignora metadados e linhas vazias. */
export function parseLrc(lrc: string): LyricLine[] {
  const out: LyricLine[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)];
    if (stamps.length === 0) continue;
    const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    if (!text) continue;
    for (const m of stamps) {
      const frac = m[3] ? Number(m[3]) / 10 ** m[3].length : 0;
      out.push({ time: Number(m[1]) * 60 + Number(m[2]) + frac, text });
    }
  }
  return out.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
}

export function parsePlain(plain: string): LyricLine[] {
  return plain
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((text) => ({ time: null, text }));
}

export function toLyrics(r: LrclibRecord): Lyrics {
  const source = { id: r.id, trackName: r.trackName, artistName: r.artistName, duration: r.duration };
  if (r.instrumental) return { synced: false, instrumental: true, lines: [], source };
  if (r.syncedLyrics) {
    const lines = parseLrc(r.syncedLyrics);
    if (lines.length) return { synced: true, instrumental: false, lines, source };
  }
  return { synced: false, instrumental: false, lines: parsePlain(r.plainLyrics ?? ""), source };
}

/** Índice do verso que está tocando no segundo `t` (-1 antes do primeiro). */
export function lineAt(lines: LyricLine[], t: number): number {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    const time = lines[i].time;
    if (time === null) return -1;
    if (time <= t + 0.05) idx = i;
    else break;
  }
  return idx;
}

/** Fim do verso i: início do próximo ou +6 s no último. */
export function lineEnd(lines: LyricLine[], i: number): number | null {
  const start = lines[i]?.time;
  if (start == null) return null;
  return lines[i + 1]?.time ?? start + 6;
}

// Pedidos em fila, um de cada vez, como pede a documentação do LRCLIB.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
}

async function request(path: string): Promise<Response> {
  return fetch(`${BASE}${path}`, { headers: { "Lrclib-Client": CLIENT } });
}

export class LyricsError extends Error {}

/** Busca a letra pelo artista, título, álbum e duração; cai para a busca geral se não achar. */
export async function findLyrics(song: Song): Promise<Lyrics | null> {
  const key = `lyrics:${song.id}`;
  const cached = (await get(key).catch(() => undefined)) as Lyrics | undefined;
  if (cached) return cached;

  return enqueue(async () => {
    const params = new URLSearchParams({ track_name: song.title, artist_name: song.artist.split(",")[0].trim() });
    if (song.album) params.set("album_name", song.album);
    if (song.durationSec) params.set("duration", String(song.durationSec));
    let record: LrclibRecord | null = null;
    const res = await request(`/get?${params}`);
    if (res.ok) record = (await res.json()) as LrclibRecord;
    else if (res.status === 429) throw new LyricsError("O serviço de letras está ocupado. Tente de novo em um minuto.");
    else if (res.status !== 404) throw new LyricsError(`O serviço de letras respondeu com erro (${res.status}).`);

    if (!record) {
      const q = new URLSearchParams({ track_name: song.title, artist_name: song.artist.split(",")[0].trim() });
      const sres = await request(`/search?${q}`);
      if (sres.ok) {
        const list = (await sres.json()) as LrclibRecord[];
        record = bestMatch(list, song.durationSec);
      }
    }
    if (!record) return null;
    const lyrics = toLyrics(record);
    await set(key, lyrics).catch(() => undefined);
    return lyrics;
  });
}

/** Escolhe o resultado com letra sincronizada e duração mais próxima. */
export function bestMatch(list: LrclibRecord[], durationSec?: number): LrclibRecord | null {
  if (!list.length) return null;
  const score = (r: LrclibRecord) => (r.syncedLyrics ? 0 : 1000) + (durationSec ? Math.abs(r.duration - durationSec) : 0);
  return [...list].sort((a, b) => score(a) - score(b))[0];
}

/** Busca músicas pelo texto livre, para quem não usa o Spotify. */
export async function searchSongs(q: string): Promise<Song[]> {
  return enqueue(async () => {
    const res = await request(`/search?${new URLSearchParams({ q })}`);
    if (res.status === 429) throw new LyricsError("O serviço de letras está ocupado. Tente de novo em um minuto.");
    if (!res.ok) throw new LyricsError(`O serviço de letras respondeu com erro (${res.status}).`);
    const list = (await res.json()) as LrclibRecord[];
    const seen = new Set<string>();
    return list
      .filter((r) => !r.instrumental && (r.syncedLyrics || r.plainLyrics))
      .filter((r) => {
        const k = `${r.artistName}|${r.trackName}`.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 15)
      .map((r) => ({
        id: `lr:${r.id}`,
        title: r.trackName,
        artist: r.artistName,
        album: r.albumName ?? "",
        durationSec: Math.round(r.duration),
        image: "",
        source: "manual" as const,
      }));
  });
}
