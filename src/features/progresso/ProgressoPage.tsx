import { useEffect, useRef, useState } from "react";
import { useCurrentTask } from "../../app/hooks";
import { useStore } from "../../app/store";
import { today, uid } from "../../lib/dates";
import { monologueMetrics } from "../../lib/metrics";
import { minutesPerWeek, reviewsPerWeek, streak } from "../../lib/progress";
import type { Monologue } from "../../lib/types";
import { Callout, Card, CardHead, Disclosure, En, MicButton, Stat, TopBar } from "../../ui";
import WeekBars from "./WeekBars";

const TARGET_SEC = 180;

export default function ProgressoPage() {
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
    <div className="screen">
      <TopBar title="Progresso" back="#/mais" />
      <div className="stats">
        <Stat value={streak(state.sessions)} label="dias seguidos" testId="streak" />
        <Stat value={totalMinutes} label="minutos no total" />
        <Stat value={state.cards.length} label="cartões" />
      </div>

      <Card>
        <WeekBars title="Minutos de estudo por semana" unit="minutos" data={minutesPerWeek(state.sessions)} />
      </Card>
      <Card>
        <WeekBars title="Cartões revisados por semana" unit="revisões" data={reviewsPerWeek(state.reviews)} />
      </Card>

      <Card>
        <CardHead title="Monólogo de 3 minutos" />
        <p className="meta">
          Grave uma vez por semana, sempre no mesmo formato, e compare com a gravação anterior. Pausa longa é um silêncio de mais de 3 segundos, medido de forma
          aproximada pelo navegador.
        </p>
        <En>{prompt}</En>
        <div className="record-row">
          <MicButton
            size="lg"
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
          <span className="record-time" aria-live="polite">
            {recording ? (elapsed >= TARGET_SEC ? `${elapsed}s. Pode parar.` : `${elapsed}s de ${TARGET_SEC}s`) : "Toque para gravar"}
          </span>
        </div>
        {recording && live && <p className="meta" lang="en">{live}</p>}
        {error && <Callout tone="error">{error}</Callout>}
      </Card>

      {latest ? (
        <div className="compare" data-testid="monologue-compare">
          <MonologueCard title="Mais recente" m={latest} />
          {previous ? <MonologueCard title="Anterior" m={previous} base={latest} /> : <p className="meta">Grave de novo na semana que vem para comparar.</p>}
        </div>
      ) : (
        <p className="meta">Nenhum monólogo gravado ainda.</p>
      )}
    </div>
  );
}

function MonologueCard({ title, m, base }: { title: string; m: Monologue; base?: Monologue }) {
  const delta = (a: number, b: number) => (a === b ? "igual" : a > b ? `+${a - b}` : `${a - b}`);
  return (
    <Card variant="flat">
      <CardHead title={title} aside={m.date.split("-").reverse().join("/")} />
      <div className="stats">
        <Stat value={m.wpm} label="palavras por minuto" />
        <Stat value={m.longPauses} label="pausas longas" />
        <Stat value={`${Math.round(m.durationSec)}s`} label="duração" />
      </div>
      {base && (
        <p className="meta">
          A gravação mais recente em relação a esta: {delta(base.wpm, m.wpm)} palavras por minuto e {delta(base.longPauses, m.longPauses)} pausas longas.
        </p>
      )}
      <Disclosure summary="Transcrição">
        <En size="sm">{m.transcript}</En>
      </Disclosure>
    </Card>
  );
}
