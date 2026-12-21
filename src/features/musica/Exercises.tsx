import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "../../app/store";
import { explainLyrics, friendlyError, type LyricsExplanation } from "../../lib/ai";
import { compareWords, type WordDiff } from "../../lib/compare";
import { checkGap, makeGaps } from "../../lib/gaps";
import { lineEnd, type Lyrics } from "../../lib/lyrics";
import { newCard } from "../../lib/srs";
import type { PhaseId, Song } from "../../lib/types";
import { Button, Callout, Card, CardHead, Chip, En, Field, Icon, MicButton } from "../../ui";
import type { PlaybackApi } from "./usePlayback";

// ---------------- Lacunas ----------------

export function GapExercise({ song, lyrics, phase, current, pb, onDone }: { song: Song; lyrics: Lyrics; phase: PhaseId; current: number; pb: PlaybackApi; onDone: (score: number) => void }) {
  const lines = useMemo(() => makeGaps(lyrics.lines.map((l) => l.text), phase, song.id), [lyrics, phase, song.id]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [autoPause, setAutoPause] = useState(true);
  const prev = useRef(current);
  const currentRef = useRef<HTMLLIElement>(null);
  const total = lines.reduce((a, l) => a + l.gaps.length, 0);

  // Pausa a música quando um verso com lacunas em branco termina.
  useEffect(() => {
    const was = prev.current;
    prev.current = current;
    if (!autoPause || checked || !pb.isPlaying || was < 0 || current === was) return;
    const pending = lines[was]?.gaps.some((g) => !(answers[`${was}:${g}`] ?? "").trim());
    if (pending) void pb.pause();
  }, [current, autoPause, checked, pb, lines, answers]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current]);

  const correct = checked ? lines.reduce((a, l, li) => a + l.gaps.filter((g) => checkGap(answers[`${li}:${g}`] ?? "", l.tokens[g].text)).length, 0) : 0;

  return (
    <Card>
      <CardHead title="Complete as lacunas" aside={`${total} lacunas, fase ${phase}`} />
      {pb.connected && lyrics.synced && (
        <label className="toggle">
          <input type="checkbox" checked={autoPause} onChange={(e) => setAutoPause(e.target.checked)} />
          Pausar a música no fim de cada verso com lacuna em branco
        </label>
      )}
      <ol className="lyrics gaps" data-testid="gaps">
        {lines.map((l, li) => {
          const start = lyrics.lines[li].time;
          const end = lineEnd(lyrics.lines, li);
          return (
            <li key={li} ref={li === current ? currentRef : undefined} className={li === current ? "lyric now" : "lyric"}>
              <span className="gap-line" lang="en">
                {l.tokens.map((t, ti) => {
                  if (!l.gaps.includes(ti)) return <span key={ti}>{t.text}</span>;
                  const key = `${li}:${ti}`;
                  const ok = checked && checkGap(answers[key] ?? "", t.text);
                  return (
                    <span key={ti} className="gap-wrap">
                      <input
                        className={["gap-input", checked && (ok ? "ok" : "wrong")].filter(Boolean).join(" ")}
                        aria-label={`Lacuna do verso ${li + 1}`}
                        value={answers[key] ?? ""}
                        size={Math.max(3, t.word.length)}
                        disabled={checked}
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        onChange={(e) => setAnswers((a) => ({ ...a, [key]: e.target.value }))}
                      />
                      {checked && !ok && <span className="gap-answer">{t.text.replace(/[^\p{L}\p{N}']/gu, "")}</span>}
                    </span>
                  );
                })}
              </span>
              {pb.connected && start !== null && end !== null && l.gaps.length > 0 && (
                <button type="button" className="btn btn-quiet btn-icon lyric-seek" aria-label={`Ouvir o verso ${li + 1}`} onClick={() => void pb.playRange(start, end)}>
                  <Icon name="play" size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ol>
      {!checked ? (
        <Button
          block
          onClick={() => {
            setChecked(true);
            const right = lines.reduce((a, l, li) => a + l.gaps.filter((g) => checkGap(answers[`${li}:${g}`] ?? "", l.tokens[g].text)).length, 0);
            onDone(total ? right / total : 0);
          }}
          disabled={total === 0}
        >
          Corrigir
        </Button>
      ) : (
        <>
          <Callout tone={correct / Math.max(1, total) >= 0.7 ? "correct" : "hint"} title={`${correct} de ${total} certas (${Math.round((correct / Math.max(1, total)) * 100)}%)`} role="status">
            <p>As palavras certas aparecem ao lado das erradas. Ouça de novo os versos que errou.</p>
          </Callout>
          <Button
            variant="secondary"
            block
            onClick={() => {
              setAnswers({});
              setChecked(false);
            }}
          >
            Fazer de novo
          </Button>
        </>
      )}
    </Card>
  );
}

// ---------------- Escolha de verso (ditado e cantar) ----------------

function useLinePicker(lyrics: Lyrics, current: number) {
  const [index, setIndex] = useState(() => Math.max(0, current));
  const line = lyrics.lines[index];
  const start = line?.time ?? null;
  const end = lineEnd(lyrics.lines, index);
  return { index, setIndex, line, start, end };
}

function LinePicker({ index, total, onChange, current }: { index: number; total: number; onChange: (i: number) => void; current: number }) {
  return (
    <div className="line-picker">
      <Button variant="quiet" size="sm" icon="back" disabled={index === 0} onClick={() => onChange(index - 1)}>
        Anterior
      </Button>
      <span className="meta">Verso {index + 1} de {total}</span>
      <Button variant="quiet" size="sm" disabled={index >= total - 1} onClick={() => onChange(index + 1)}>
        Próximo
      </Button>
      {current >= 0 && current !== index && (
        <Button variant="quiet" size="sm" onClick={() => onChange(current)}>
          Verso atual
        </Button>
      )}
    </div>
  );
}

function Diff({ result }: { result: { diff: WordDiff[]; score: number } }) {
  return (
    <div className="diff" aria-label="Comparação">
      <div className="diff-words" lang="en">
        {result.diff.map((d, i) => (
          <span key={i} className={`w-${d.status}`} title={d.status === "missing" ? "faltou" : d.status === "extra" ? "a mais" : "certo"}>
            {d.word}
          </span>
        ))}
      </div>
      <p className="meta">{Math.round(result.score * 100)}% das palavras do verso</p>
    </div>
  );
}

// ---------------- Ditado ----------------

export function DictationExercise({ lyrics, current, pb, onDone }: { lyrics: Lyrics; current: number; pb: PlaybackApi; onDone: (score: number) => void }) {
  const { index, setIndex, line, start, end } = useLinePicker(lyrics, current);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ diff: WordDiff[]; score: number } | null>(null);

  const change = (i: number) => {
    setIndex(i);
    setText("");
    setResult(null);
  };

  return (
    <Card>
      <CardHead title="Ditado" aside="escreva o verso que ouviu" />
      <LinePicker index={index} total={lyrics.lines.length} onChange={change} current={current} />
      {pb.connected && start !== null && end !== null ? (
        <Button variant="secondary" block icon="play" onClick={() => void pb.playRange(start, end)}>
          Tocar o verso
        </Button>
      ) : (
        <p className="meta">Ouça a música e pare no verso {index + 1} para escrever.</p>
      )}
      <Field label="O que você ouviu">
        <textarea className="input en" rows={2} value={text} onChange={(e) => setText(e.target.value)} disabled={!!result} autoCapitalize="off" spellCheck={false} />
      </Field>
      {!result ? (
        <Button
          block
          disabled={!text.trim()}
          onClick={() => {
            const r = compareWords(line.text, text);
            setResult(r);
            onDone(r.score);
          }}
        >
          Verificar
        </Button>
      ) : (
        <>
          <Diff result={result} />
          <En>{line.text}</En>
          <Button variant="secondary" block onClick={() => change(Math.min(index + 1, lyrics.lines.length - 1))}>
            Próximo verso
          </Button>
        </>
      )}
    </Card>
  );
}

// ---------------- Cantar junto ----------------

export function SingExercise({ lyrics, current, pb, onDone }: { lyrics: Lyrics; current: number; pb: PlaybackApi; onDone: (score: number) => void }) {
  const { index, setIndex, line, start, end } = useLinePicker(lyrics, current);
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState<{ diff: WordDiff[]; score: number } | null>(null);
  const [error, setError] = useState("");

  const change = (i: number) => {
    setIndex(i);
    setHeard("");
    setResult(null);
  };

  return (
    <Card>
      <CardHead title="Cantar junto" aside="o app confere as palavras" />
      <LinePicker index={index} total={lyrics.lines.length} onChange={change} current={current} />
      <En>{line.text}</En>
      <div className="btn-row">
        {pb.connected && start !== null && end !== null && (
          <Button variant="secondary" icon="play" onClick={() => void pb.playRange(start, end)}>
            Ouvir
          </Button>
        )}
        <MicButton
          label="Cantar"
          onStart={() => {
            setError("");
            setResult(null);
          }}
          onInterim={setHeard}
          onResult={(t) => {
            setHeard(t);
            if (!t) return;
            const r = compareWords(line.text, t);
            setResult(r);
            onDone(r.score);
          }}
          onError={setError}
        />
      </div>
      {error && <Callout tone="error">{error}</Callout>}
      {heard && !result && <p className="meta" lang="en">{heard}</p>}
      {result && <Diff result={result} />}
    </Card>
  );
}

// ---------------- Explicação com IA ----------------

export function ExplainPanel({ song, lines, level, onClear }: { song: Song; lines: string[]; level: string; onClear: () => void }) {
  const { state, update } = useStore();
  const [data, setData] = useState<LyricsExplanation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<Set<number>>(new Set());
  const key = lines.join("\n");

  useEffect(() => {
    setData(null);
    setError("");
  }, [key]);

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      setData(await explainLyrics(state.settings, lines, song, level));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card variant="accent" data-testid="explain">
      <CardHead title="Trecho selecionado" aside={`${lines.length} de 2 versos`} />
      {lines.map((l) => (
        <En key={l} size="sm">
          {l}
        </En>
      ))}
      {!data && (
        <div className="btn-row">
          <Button icon="bulb" onClick={() => void run()} disabled={busy || !state.settings.apiKey}>
            {busy ? "Explicando…" : "Explicar com IA"}
          </Button>
          <Button variant="quiet" onClick={onClear}>
            Limpar
          </Button>
        </div>
      )}
      {!state.settings.apiKey && <p className="meta">Cole a sua chave da API em Configurações para usar a explicação.</p>}
      {error && <Callout tone="error" title="Não deu certo">{error}</Callout>}
      {data && (
        <>
          <p>{data.meaning}</p>
          <ul className="plain-list">
            {data.items.map((it, i) => (
              <li key={i} className="explain-item">
                <div>
                  <En size="sm" as="div">
                    <strong>{it.expression}</strong>
                  </En>
                  <Chip>{it.kind}</Chip>
                  <p className="meta">{it.explanation}</p>
                  <p className="meta">
                    Forma padrão: <span lang="en">{it.standard}</span>
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={added.has(i)}
                  onClick={() => {
                    update((s) => ({ ...s, cards: [...s.cards, newCard(`${it.expression}\n(${song.title}, ${song.artist})`, it.standard, it.explanation)] }));
                    setAdded((a) => new Set(a).add(i));
                  }}
                >
                  {added.has(i) ? "Cartão criado" : "Criar cartão"}
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="quiet" onClick={onClear}>
            Escolher outro trecho
          </Button>
        </>
      )}
    </Card>
  );
}
