import { useEffect, useState } from "react";
import { go, useRoute } from "../../app/router";
import { useStore } from "../../app/store";
import { searchSongs } from "../../lib/lyrics";
import { loadTokens, myPlaylists, playlistItems, savedTracks, searchTracks, topTracks, type PlaylistSummary } from "../../lib/spotify";
import type { Song } from "../../lib/types";
import { Button, Callout, Card, Chip, Empty, Field, Icon, Segmented, TopBar } from "../../ui";

type Tab = "recentes" | "spotify" | "buscar";
type SpotifySource = "mes" | "semestre" | "curtidas" | "playlists";

export default function MusicaPage() {
  const { params } = useRoute();
  const tab: Tab = (["recentes", "spotify", "buscar"] as Tab[]).includes(params.get("tab") as Tab) ? (params.get("tab") as Tab) : "recentes";
  const connected = !!loadTokens();
  const [notice, setNotice] = useState(() => {
    const n = sessionStorage.getItem("english-learn-spotify-notice") ?? "";
    sessionStorage.removeItem("english-learn-spotify-notice");
    return n;
  });

  return (
    <div className="screen">
      <TopBar title="Música" subtitle="Listening com as suas músicas" back="#/mais" />
      {notice && (
        <Callout tone={notice.startsWith("error") ? "error" : "correct"} title={notice.startsWith("error") ? "Spotify não conectado" : "Spotify conectado"}>
          <p>{notice.replace(/^error: /, "")}</p>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setNotice("")}>
            Fechar
          </button>
        </Callout>
      )}
      <Segmented<Tab>
        label="Origem das músicas"
        items={[
          { id: "recentes", label: "Recentes" },
          { id: "spotify", label: "Spotify" },
          { id: "buscar", label: "Buscar" },
        ]}
        value={tab}
        hrefFor={(t) => (t === "recentes" ? "#/musica" : `#/musica?tab=${t}`)}
      />
      {tab === "recentes" && <Recentes />}
      {tab === "spotify" && (connected ? <SpotifyLibrary /> : <ConnectHint />)}
      {tab === "buscar" && <Buscar connected={connected} />}
    </div>
  );
}

function ConnectHint() {
  return (
    <Card>
      <h2 className="card-title">Conecte o seu Spotify</h2>
      <p>Com o Spotify conectado, você escolhe entre as suas mais ouvidas, curtidas e playlists, e o app controla a música no seu celular durante os exercícios.</p>
      <p className="meta">Sem Spotify, use a aba Buscar: a letra e os exercícios funcionam do mesmo jeito.</p>
      <a className="btn btn-primary btn-block" href="#/config">
        Conectar em Configurações
      </a>
    </Card>
  );
}

/** Abre a música: guarda nas recentes e vai para a prática. */
export function useOpenSong() {
  const { update } = useStore();
  return (song: Song) => {
    update((s) => ({ ...s, music: { ...s.music, recent: [song, ...s.music.recent.filter((x) => x.id !== song.id)].slice(0, 30) } }));
    go(`#/musica/tocar?id=${encodeURIComponent(song.id)}`);
  };
}

function SongList({ songs, label }: { songs: Song[]; label: string }) {
  const open = useOpenSong();
  const { state } = useStore();
  const last = (id: string) => [...state.music.logs].reverse().find((l) => l.songId === id);
  return (
    <ul className="list-group song-list" aria-label={label}>
      {songs.map((s) => {
        const l = last(s.id);
        return (
          <li key={s.id}>
            <button type="button" className="list-item song-item" onClick={() => open(s)}>
              {s.image ? <img className="cover" src={s.image} alt="" width={44} height={44} loading="lazy" /> : <span className="cover cover-empty"><Icon name="wave" size={20} /></span>}
              <span className="song-text">
                <span className="list-item-title" lang="en">{s.title}</span>
                <span className="list-item-desc">{s.artist}</span>
              </span>
              <span className="list-item-trailing">{l ? <Chip>{Math.round(l.score * 100)}%</Chip> : <Icon name="chev" size={20} />}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Recentes() {
  const { state } = useStore();
  const songs = state.music.recent;
  if (!songs.length) {
    return (
      <Card>
        <Empty title="Nenhuma música ainda">Escolha uma música no Spotify ou na busca para começar.</Empty>
      </Card>
    );
  }
  return <SongList songs={songs} label="Praticadas recentemente" />;
}

function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    fn()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, error, loading };
}

const SOURCES: { id: SpotifySource; label: string }[] = [
  { id: "mes", label: "Mais ouvidas no mês" },
  { id: "semestre", label: "Mais ouvidas em 6 meses" },
  { id: "curtidas", label: "Curtidas" },
  { id: "playlists", label: "Playlists" },
];

function SpotifyLibrary() {
  const [source, setSource] = useState<SpotifySource>("mes");
  const [playlist, setPlaylist] = useState<PlaylistSummary | null>(null);

  return (
    <>
      <div className="chip-row" role="tablist" aria-label="Biblioteca do Spotify">
        {SOURCES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={source === s.id}
            className={source === s.id ? "chip action chip-btn" : "chip chip-btn"}
            onClick={() => {
              setSource(s.id);
              setPlaylist(null);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
      {source === "playlists" && !playlist && <Playlists onPick={setPlaylist} />}
      {source === "playlists" && playlist && (
        <>
          <Button variant="quiet" size="sm" icon="back" onClick={() => setPlaylist(null)}>
            Playlists
          </Button>
          <Tracks key={playlist.id} load={() => playlistItems(playlist.id)} label={playlist.name} />
        </>
      )}
      {source === "mes" && <Tracks key="mes" load={() => topTracks("short_term")} label="Mais ouvidas no mês" />}
      {source === "semestre" && <Tracks key="semestre" load={() => topTracks("medium_term")} label="Mais ouvidas em 6 meses" />}
      {source === "curtidas" && <Tracks key="curtidas" load={savedTracks} label="Curtidas" />}
    </>
  );
}

function Tracks({ load, label }: { load: () => Promise<Song[]>; label: string }) {
  const { data, error, loading } = useLoad(load, [label]);
  if (loading) return <p className="meta" role="status">Carregando músicas…</p>;
  if (error) return <Callout tone="error" title="Não deu certo">{error}</Callout>;
  if (!data?.length) return <Card><Empty title="Nenhuma música aqui">Ouça mais no Spotify ou escolha outra origem.</Empty></Card>;
  return <SongList songs={data} label={label} />;
}

function Playlists({ onPick }: { onPick: (p: PlaylistSummary) => void }) {
  const { data, error, loading } = useLoad(myPlaylists, []);
  if (loading) return <p className="meta" role="status">Carregando playlists…</p>;
  if (error) return <Callout tone="error" title="Não deu certo">{error}</Callout>;
  if (!data?.length) return <Card><Empty title="Nenhuma playlist">Crie uma playlist no Spotify com músicas em inglês.</Empty></Card>;
  return (
    <ul className="list-group song-list" aria-label="Minhas playlists">
      {data.map((p) => (
        <li key={p.id}>
          <button type="button" className="list-item song-item" onClick={() => onPick(p)}>
            {p.image ? <img className="cover" src={p.image} alt="" width={44} height={44} loading="lazy" /> : <span className="cover cover-empty"><Icon name="cards" size={20} /></span>}
            <span className="song-text">
              <span className="list-item-title">{p.name}</span>
              <span className="list-item-desc">{p.total} itens</span>
            </span>
            <span className="list-item-trailing"><Icon name="chev" size={20} /></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Buscar({ connected }: { connected: boolean }) {
  const [q, setQ] = useState("");
  const [artist, setArtist] = useState("");
  const [title, setTitle] = useState("");
  const [useSpotify, setUseSpotify] = useState(connected);
  const [results, setResults] = useState<Song[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (query: string, spotify: boolean) => {
    if (!query.trim()) return;
    setBusy(true);
    setError("");
    try {
      setResults(spotify ? await searchTracks(query) : await searchSongs(query));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card>
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(q, useSpotify);
          }}
        >
          <Field label="Artista ou música">
            <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: Coldplay Yellow" enterKeyHint="search" />
          </Field>
          {connected && (
            <Segmented<string>
              label="Onde buscar"
              items={[
                { id: "spotify", label: "No Spotify" },
                { id: "letras", label: "Nas letras" },
              ]}
              value={useSpotify ? "spotify" : "letras"}
              onChange={(v) => setUseSpotify(v === "spotify")}
            />
          )}
          <Button type="submit" block icon="wave" disabled={busy || !q.trim()}>
            {busy ? "Buscando…" : "Buscar"}
          </Button>
        </form>
      </Card>

      {error && <Callout tone="error" title="Não deu certo">{error}</Callout>}
      {results && (results.length ? <SongList songs={results} label="Resultados" /> : <Card><Empty title="Nada encontrado">Tente outro nome ou confira a grafia.</Empty></Card>)}

      <Card variant="flat">
        <h2 className="card-title">Adicionar à mão</h2>
        <p className="meta">Para uma música que você ouve fora do Spotify. O app procura a letra pelo artista e pelo título.</p>
        <div className="field-row">
          <Field label="Artista">
            <input className="input" value={artist} onChange={(e) => setArtist(e.target.value)} />
          </Field>
          <Field label="Título">
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
        <Button variant="secondary" block icon="plus" disabled={busy || !artist.trim() || !title.trim()} onClick={() => void run(`${artist} ${title}`, false)}>
          Procurar letra
        </Button>
      </Card>
    </>
  );
}
