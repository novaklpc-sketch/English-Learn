import { useCallback, useEffect, useRef, useState } from "react";
import { currentPlayback, loadTokens, pause, playTrack, resume, seek, SpotifyError, type Playback } from "../../lib/spotify";

const POLL_MS = 1000;
const TICK_MS = 200;

export interface PlaybackApi {
  connected: boolean;
  /** Posição estimada (segundos) da música atual, se for esta música. */
  position: number | null;
  isPlaying: boolean;
  isThisTrack: boolean;
  error: string;
  play: (fromSec?: number) => Promise<void>;
  pause: () => Promise<void>;
  seekTo: (sec: number) => Promise<void>;
  /** Toca de `startSec` e pausa em `endSec`. */
  playRange: (startSec: number, endSec: number) => Promise<void>;
}

/**
 * Acompanha o player do Spotify (app no celular ou outro aparelho) e estima a posição entre as leituras.
 */
export function usePlayback(trackUri: string | undefined): PlaybackApi {
  const connected = !!loadTokens() && !!trackUri;
  const [pb, setPb] = useState<Playback | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const stopAt = useRef<number | null>(null);

  const poll = useCallback(async () => {
    try {
      setPb(await currentPlayback());
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    if (!connected) return;
    void poll();
    const p = setInterval(() => {
      if (document.visibilityState === "visible") void poll();
    }, POLL_MS);
    const t = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => {
      clearInterval(p);
      clearInterval(t);
    };
  }, [connected, poll]);

  const isThisTrack = !!pb && !!trackUri && pb.trackUri === trackUri;
  const isPlaying = isThisTrack && pb!.isPlaying;
  const position = isThisTrack ? (pb!.progressMs + (pb!.isPlaying ? now - pb!.fetchedAt : 0)) / 1000 : null;

  // Pausa no fim de um trecho pedido por playRange.
  useEffect(() => {
    if (stopAt.current !== null && position !== null && isPlaying && position >= stopAt.current) {
      stopAt.current = null;
      void pause().then(poll).catch(() => undefined);
    }
  }, [position, isPlaying, poll]);

  const run = useCallback(
    async (fn: () => Promise<void>) => {
      try {
        setError("");
        await fn();
        setTimeout(() => void poll(), 350);
      } catch (e) {
        setError(e instanceof SpotifyError || e instanceof Error ? e.message : String(e));
      }
    },
    [poll],
  );

  return {
    connected,
    position,
    isPlaying,
    isThisTrack,
    error,
    play: (fromSec) =>
      run(async () => {
        if (!trackUri) return;
        if (isThisTrack && fromSec === undefined) await resume();
        else await playTrack(trackUri, (fromSec ?? 0) * 1000);
        setPb((p) => (p ? { ...p, isPlaying: true, trackUri, progressMs: fromSec !== undefined ? fromSec * 1000 : p.progressMs, fetchedAt: Date.now() } : p));
      }),
    pause: () =>
      run(async () => {
        stopAt.current = null;
        await pause();
        setPb((p) => (p ? { ...p, isPlaying: false, progressMs: (position ?? 0) * 1000, fetchedAt: Date.now() } : p));
      }),
    seekTo: (sec) =>
      run(async () => {
        if (!isThisTrack && trackUri) await playTrack(trackUri, sec * 1000);
        else await seek(sec * 1000);
        setPb((p) => (p ? { ...p, progressMs: sec * 1000, fetchedAt: Date.now() } : p));
      }),
    playRange: (startSec, endSec) =>
      run(async () => {
        if (!trackUri) return;
        stopAt.current = endSec;
        if (isThisTrack) {
          await seek(startSec * 1000);
          if (!isPlaying) await resume();
        } else {
          await playTrack(trackUri, startSec * 1000);
        }
        setPb({ isPlaying: true, progressMs: startSec * 1000, trackUri, fetchedAt: Date.now() });
      }),
  };
}
