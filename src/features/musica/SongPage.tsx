import { useEffect, useRef, useState } from "react";
import { useCurrentTask } from "../../app/hooks";
import { useRoute } from "../../app/router";
import { useStore } from "../../app/store";
import { findLyrics, lineAt, lineEnd, type Lyrics } from "../../lib/lyrics";
import { today } from "../../lib/dates";
import type { MusicExercise, Song } from "../../lib/types";
import { Callout, Card, Empty, Icon, Segmented, TopBar } from "../../ui";
import { DictationExercise, ExplainPanel, GapExercise, SingExercise } from "./Exercises";
import { usePlayback, type PlaybackApi } from "./usePlayback";

type Mode = "letra" | "lacunas" | "ditado" | "cantar";

export default function SongPage() {
  const { params } = useRoute();
  const { state } = useStore();
  const id = params.get("id") ?? "";
  const song = state.music.recent.find((s) => s.id === id);
  if (!song) {
    return (
      <div className="screen">
        <TopBar title="Música" back="#/musica" />
        <Card>
          <Empty title="Música não encontrada">Volte e escolha uma música de novo.</Empty>
        </Card>
      </div>
    );
  }
  return <SongView key={song.id} song={song} />;
}

function SongView({ song }: { song: Song }) {
  const { update, addPractice } = useStore();
  const { phase, level } = useCurrentTask();
  const [lyrics, setLyrics] = useState<Lyrics | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<Mode>("letra");
  const pb = usePlayback(song.spotifyUri);
  const openedAt = useRef(Date.now());
  const lastLogAt = useRef(Date.now());

  useEffect(() => {
    let alive = true;
    findLyrics(song)
      .then((l) => alive && setLyrics(l))
      .catch((e) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setLyrics(null);
      });
    return () => {
      alive = false;
    };
  }, [song]);

  // O tempo nesta tela conta para a etapa Ouvir da sessão do dia. Ele é somado ao sair da
  // tela e também quando o app vai para segundo plano, porque o iPhone pode fechá-lo depois.
  useEffect(() => {
    const flush = () => {
      const t = Date.now();
      if (openedAt.current) addPractice("input", (t - openedAt.current) / 1000);
      openedAt.current = document.visibilityState === "visible" ? t : 0;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else if (!openedAt.current) openedAt.current = Date.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [addPractice]);

  const log = (exercise: MusicExercise, score: number) => {
    const minutes = Math.max(1, Math.round((Date.now() - lastLogAt.current) / 60000));
    lastLogAt.current = Date.now();
    update((s) => ({ ...s, music: { ...s.music, logs: [...s.music.logs, { songId: song.id, date: today(), exercise, score, minutes }] } }));
  };

  const lines = lyrics?.lines ?? [];
  const current = lyrics?.synced && pb.position !== null ? lineAt(lines, pb.position) : -1;
  const spotifyId = song.spotifyUri?.split(":").pop();
  const youtube = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.artist} ${song.title}`)}`;

  return (
    <div className="screen">
      <TopBar title={song.title} subtitle={song.artist} back="#/musica" />

      <Card>
        <div className="song-head">
          {song.image ? <img className="cover lg" src={song.image} alt="" width={64} height={64} /> : <span className="cover lg cover-empty"><Icon name="wave" size={28} /></span>}
          <div className="song-text">
            <h2 className="card-title" lang="en">{song.title}</h2>
            <p className="meta">{song.artist}{song.album ? `, ${song.album}` : ""}</p>
          </div>
        </div>
        {pb.connected ? <PlayerBar pb={pb} lyrics={lyrics ?? null} current={current} /> : (
          <div className="btn-row">
            {spotifyId && <a className="btn btn-secondary btn-sm" href={`https://open.spotify.com/track/${spotifyId}`} target="_blank" rel="noreferrer">Abrir no Spotify</a>}
            <a className="btn btn-secondary btn-sm" href={youtube} target="_blank" rel="noreferrer">Ouvir no YouTube</a>
          </div>
        )}
        {!pb.connected && <p className="meta">Conecte o Spotify em Configurações para o app tocar, pausar e repetir os versos sozinho.</p>}
      </Card>

      {lyrics === undefined && <p className="meta" role="status">Procurando a letra…</p>}
      {error && <Callout tone="error" title="Não deu certo">{error}</Callout>}
      {lyrics === null && !error && (
        <Callout tone="hint" title="Letra não encontrada">
          <p>O serviço de letras ainda não tem esta música. Escolha outra ou tente mais tarde.</p>
        </Callout>
      )}
      {lyrics?.instrumental && (
        <Callout tone="hint" title="Música instrumental">
          <p>Esta música não tem letra. Escolha uma cantada em inglês.</p>
        </Callout>
      )}

      {lyrics && !lyrics.instrumental && lines.length > 0 && (
        <>
          {!lyrics.synced && <p className="meta">Esta letra não tem o tempo de cada verso: o destaque e as pausas automáticas ficam desligados.</p>}
          <Segmented<Mode>
            label="Modo de prática"
            items={[
              { id: "letra", label: "Letra" },
              { id: "lacunas", label: "Lacunas" },
              { id: "ditado", label: "Ditado" },
              { id: "cantar", label: "Cantar" },
            ]}
            value={mode}
            onChange={setMode}
          />
          {mode === "letra" && <LyricsMode song={song} lyrics={lyrics} current={current} pb={pb} level={level} />}
          {mode === "lacunas" && <GapExercise song={song} lyrics={lyrics} phase={phase.id} current={current} pb={pb} onDone={(s) => log("lacunas", s)} />}
          {mode === "ditado" && <DictationExercise lyrics={lyrics} current={current} pb={pb} onDone={(s) => log("ditado", s)} />}
          {mode === "cantar" && <SingExercise lyrics={lyrics} current={current} pb={pb} onDone={(s) => log("cantar", s)} />}
          <p className="meta lyrics-credit">Letra: LRCLIB. Fica só neste aparelho, para estudo pessoal.</p>
        </>
      )}
    </div>
  );
}

function PlayerBar({ pb, lyrics, current }: { pb: PlaybackApi; lyrics: Lyrics | null; current: number }) {
  const synced = !!lyrics?.synced;
  const start = synced && current >= 0 ? lyrics!.lines[current].time! : null;
  const end = synced && current >= 0 ? lineEnd(lyrics!.lines, current) : null;
  const pos = pb.position;
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="player" data-testid="player">
      <div className="player-buttons">
        <button type="button" className="btn btn-quiet btn-icon" aria-label="Voltar 5 segundos" disabled={pos === null} onClick={() => void pb.seekTo(Math.max(0, (pos ?? 0) - 5))}>
          <span className="skip-label">-5</span>
        </button>
        {pb.isPlaying ? (
          <button type="button" className="mic sm" aria-label="Pausar" onClick={() => void pb.pause()}>
            <Icon name="pause" size={22} />
          </button>
        ) : (
          <button type="button" className="mic sm" aria-label="Tocar" onClick={() => void pb.play()}>
            <Icon name="play" size={22} />
          </button>
        )}
        <button type="button" className="btn btn-quiet btn-sm" disabled={start === null || end === null} onClick={() => start !== null && end !== null && void pb.playRange(start, end)}>
          Repetir verso
        </button>
      </div>
      <p className="meta player-status" aria-live="polite">
        {pb.isThisTrack && pos !== null ? `${pb.isPlaying ? "Tocando" : "Pausado"} em ${mm(pos)}` : "Toque em Tocar para começar a música no seu Spotify."}
      </p>
      {pb.error && <Callout tone="error">{pb.error}</Callout>}
    </div>
  );
}

function LyricsMode({ song, lyrics, current, pb, level }: { song: Song; lyrics: Lyrics; current: number; pb: PlaybackApi; level: string }) {
  const [selected, setSelected] = useState<number[]>([]);
  const currentRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current]);

  const toggle = (i: number) =>
    setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : s.length >= 2 ? [s[1], i] : [...s, i].sort((a, b) => a - b)));

  return (
    <>
      <p className="meta">Toque em até 2 versos para a IA explicar. O ícone de play leva a música até o verso.</p>
      <ol className="lyrics" data-testid="lyrics">
        {lyrics.lines.map((l, i) => (
          <li key={i} ref={i === current ? currentRef : undefined} className={["lyric", i === current && "now", selected.includes(i) && "selected"].filter(Boolean).join(" ")}>
            <button type="button" className="lyric-text" aria-pressed={selected.includes(i)} onClick={() => toggle(i)} lang="en">
              {l.text}
            </button>
            {pb.connected && l.time !== null && (
              <button type="button" className="btn btn-quiet btn-icon lyric-seek" aria-label={`Tocar a partir de: ${l.text}`} onClick={() => void pb.seekTo(l.time!)}>
                <Icon name="play" size={14} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {selected.length > 0 && <ExplainPanel song={song} lines={selected.map((i) => lyrics.lines[i].text)} level={level} onClear={() => setSelected([])} />}
    </>
  );
}

