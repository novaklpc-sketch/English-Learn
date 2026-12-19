import { useEffect, useRef, useState } from "react";
import MicButton from "../components/MicButton";
import WeekBars from "../components/WeekBars";
import { useCurrentTask } from "../hooks";
import { today, uid } from "../lib/dates";
import { monologueMetrics } from "../lib/metrics";
import { minutesPerWeek, reviewsPerWeek, streak } from "../lib/progress";
import type { Monologue } from "../lib/types";
import { useStore } from "../store";

const TARGET_SEC = 180;

export default function Progresso() {
  const { state, update } = useStore();
  const { task } = useCurrentTask();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState("");
  const [error, setError] = useState("");
  const startRef = useRef(0);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setElapsed(Math.round((performance.now() - startRef.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [recording]);

  const prompt = `Talk for 3 minutes about this situation, as if it were real: ${task.scenario}`;
  const monologues = [...state.monologues].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const [latest, previous] = monologues;
  const totalMinutes = state.sessions.reduce((a, s) => a + s.minutes, 0);

  const save = (transcript: string, times: number[]) => {
    setRecording(false);
    const durationSec = Math.max(1, Math.round((performance.now() - startRef.current) / 1000));
    if (!transcript.trim()) return;
    const m = monologueMetrics(transcript, durationSec, [startRef.current, ...times]);
    const item: Monologue = { id: uid(), date: today(), prompt, transcript, durationSec, wpm: m.wpm, longPauses: m.longPauses };
    update((s) => ({ ...s, monologues: [...s.monologues, item] }));
  };

  return (
    <>
      <section className="card">
        <h2>Progresso</h2>
        <div className="stats">
          <div className="stat"><span className="stat-value" data-testid="streak">{streak(state.sessions)}</span><span className="stat-label">dias seguidos</span></div>
          <div className="stat"><span className="stat-value">{totalMinutes}</span><span className="stat-label">minutos no total</span></div>
          <div className="stat"><span className="stat-value">{state.cards.length}</span><span className="stat-label">cartões</span></div>
        </div>
        <WeekBars title="Minutos de estudo por semana" unit="minutos" data={minutesPerWeek(state.sessions)} />
        <WeekBars title="Cartões revisados por semana" unit="revisões" data={reviewsPerWeek(state.reviews)} />
      </section>

      <section className="card">
        <h2>Monólogo semanal de 3 minutos</h2>
        <p className="small muted">Grave uma vez por semana, sempre no mesmo formato, e compare com a gravação anterior. Pausa longa é um silêncio de mais de 3 segundos (medida aproximada pelo navegador).</p>
        <p><strong>{prompt}</strong></p>
        <div className="row gap wrap">
          <MicButton
            continuous
            label="Gravar monólogo"
            onStart={() => {
              setError("");
              setLive("");
              startRef.current = performance.now();
              setElapsed(0);
              setRecording(true);
            }}
            onInterim={setLive}
            onResult={save}
            onError={setError}
          />
          {recording && <span className={elapsed >= TARGET_SEC ? "success" : "mono"}>{elapsed}s {elapsed >= TARGET_SEC ? "· pode parar" : `/ ${TARGET_SEC}s`}</span>}
        </div>
        {recording && live && <p className="small muted">{live}</p>}
        {error && <p className="error small">{error}</p>}

        {latest ? (
          <div className="compare" data-testid="monologue-compare">
            <MonologueCard title="Mais recente" m={latest} />
            {previous ? <MonologueCard title="Anterior" m={previous} base={latest} /> : <p className="small muted">Grave de novo na semana que vem para comparar.</p>}
          </div>
        ) : (
          <p className="muted small">Nenhum monólogo gravado ainda.</p>
        )}
      </section>
    </>
  );
}

function MonologueCard({ title, m, base }: { title: string; m: Monologue; base?: Monologue }) {
  const delta = (a: number, b: number) => (a === b ? "igual" : a > b ? `+${a - b}` : `${a - b}`);
  return (
    <div className="mono-card">
      <p className="eyebrow">{title} · {m.date}</p>
      <div className="stats">
        <div className="stat"><span className="stat-value">{m.wpm}</span><span className="stat-label">palavras/min</span></div>
        <div className="stat"><span className="stat-value">{m.longPauses}</span><span className="stat-label">pausas longas</span></div>
        <div className="stat"><span className="stat-value">{Math.round(m.durationSec)}s</span><span className="stat-label">duração</span></div>
      </div>
      {base && (
        <p className="small">
          A mais recente em relação a esta: {delta(base.wpm, m.wpm)} palavras/min, {delta(base.longPauses, m.longPauses)} pausas longas.
        </p>
      )}
      <details className="small"><summary>Transcrição</summary><p>{m.transcript}</p></details>
    </div>
  );
}
