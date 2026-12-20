import { useEffect, useRef, useState } from "react";
import { go } from "../../app/router";
import { useStore } from "../../app/store";
import { phaseById } from "../../data/tasks";
import { assessSpeaking, friendlyError } from "../../lib/ai";
import { today } from "../../lib/dates";
import { efsetToCefr, lowerLevel, phaseForLevel } from "../../lib/state";
import type { Cefr, SpeakingAssessment } from "../../lib/types";
import { Button, Callout, Card, CardHead, En, Field, MicButton, TopBar } from "../../ui";

const LEVELS: Cefr[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const QUESTION = "Tell me about your job and a challenge you faced recently.";

export default function DiagnosticoPage() {
  const { state, update } = useStore();
  const p = state.profile;
  const [score, setScore] = useState(p.efsetScore?.toString() ?? "");
  const [comp, setComp] = useState<Cefr | "">(p.comprehension ?? "");
  const [transcript, setTranscript] = useState(p.speakingTranscript);
  const [duration, setDuration] = useState(120);
  const [assessment, setAssessment] = useState<SpeakingAssessment | null>(p.speaking);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startRef.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [recording]);

  const onScore = (v: string) => {
    setScore(v);
    const n = Number(v);
    if (v !== "" && n >= 0 && n <= 100) setComp(efsetToCefr(n));
  };

  const evaluate = async () => {
    setBusy(true);
    setError("");
    try {
      setAssessment(await assessSpeaking(state.settings, transcript, duration));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const entry = comp && assessment ? lowerLevel(comp, assessment.overall) : null;
  const phase = entry ? phaseForLevel(entry) : null;
  const words = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;

  const apply = () => {
    if (!entry || !phase || !comp || !assessment) return;
    update((s) => ({
      ...s,
      profile: {
        comprehension: comp,
        efsetScore: score === "" ? null : Number(score),
        speaking: assessment,
        speakingTranscript: transcript,
        entryLevel: entry,
        phase,
        diagnosedAt: today(),
      },
      track: { phase, taskIndex: 0, taskStartedAt: today() },
    }));
    go("#/");
  };

  return (
    <div className="screen">
      <TopBar title="Diagnóstico" subtitle="Refaça a cada 3 meses" back="#/mais" />

      <Card>
        <CardHead title="1. Compreensão" aside="leitura e escuta" />
        <p>
          Faça o{" "}
          <a href="https://efset.org/ef-set-50" target="_blank" rel="noreferrer">
            EF SET de 50 minutos
          </a>{" "}
          (gratuito). Depois informe a nota ou o nível que ele mostrou.
        </p>
        <div className="field-row">
          <Field label="Nota (0 a 100)">
            <input className="input" type="number" inputMode="numeric" min={0} max={100} value={score} onChange={(e) => onScore(e.target.value)} />
          </Field>
          <Field label="Nível CEFR">
            <select className="input" value={comp} onChange={(e) => setComp(e.target.value as Cefr)}>
              <option value="">Escolha</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHead title="2. Fala" aside="2 minutos, sem preparar" />
        <p>Responda em voz alta:</p>
        <En>{QUESTION}</En>
        <div className="record-row">
          <MicButton
            size="lg"
            continuous
            label="Gravar resposta"
            onStart={() => {
              setTranscript("");
              setError("");
              startRef.current = Date.now();
              setElapsed(0);
              setRecording(true);
            }}
            onInterim={setTranscript}
            onResult={(t) => {
              setRecording(false);
              setTranscript(t);
              setDuration(Math.max(10, Math.round((Date.now() - startRef.current) / 1000)));
            }}
            onError={setError}
          />
          <span className="record-time" aria-live="polite">
            {recording ? (elapsed >= 120 ? `${elapsed}s. Pode parar.` : `${elapsed}s de 120s`) : "Toque para gravar"}
          </span>
        </div>
        <Field label="Transcrição" hint="Pode colar ou corrigir erros do reconhecimento de fala, mas não os seus.">
          <textarea className="input en" rows={5} value={transcript} onChange={(e) => setTranscript(e.target.value)} />
        </Field>
        <Button block onClick={evaluate} disabled={busy || words < 15}>
          {busy ? "Avaliando…" : "Avaliar minha fala com IA"}
        </Button>
        {words > 0 && words < 15 && <p className="meta">Fale pelo menos 15 palavras para a avaliação.</p>}
        {error && <Callout tone="error" title="Não deu certo" role="alert">{error}</Callout>}
        {assessment && (
          <div className="assessment" data-testid="assessment">
            <table className="data-table">
              <tbody>
                <tr><th>Repertório</th><td>{assessment.range}</td></tr>
                <tr><th>Correção</th><td>{assessment.accuracy}</td></tr>
                <tr><th>Fluência</th><td>{assessment.fluency}</td></tr>
                <tr><th>Coerência</th><td>{assessment.coherence}</td></tr>
                <tr><th>Geral</th><td><strong>{assessment.overall}</strong></td></tr>
              </tbody>
            </table>
            <p className="field-label">O que mais faria seu nível subir</p>
            <ul className="criteria">
              {assessment.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card variant={entry ? "accent" : "flat"} data-testid="result">
        <CardHead title="3. Resultado" />
        {entry && phase ? (
          <>
            <div className="stats">
              <div className="stat"><span className="stat-value">{comp}</span><span className="stat-label">compreensão</span></div>
              <div className="stat"><span className="stat-value">{assessment!.overall}</span><span className="stat-label">fala</span></div>
              <div className="stat"><span className="stat-value">{entry}</span><span className="stat-label">entrada</span></div>
            </div>
            <p>Nível de entrada (o menor dos dois): {entry}</p>
            <p>
              Fase atribuída: <strong>{phaseById(phase).name}</strong>
            </p>
            <Button block onClick={apply}>
              Aplicar e começar
            </Button>
          </>
        ) : (
          <p className="meta">Preencha a compreensão e avalie a fala para ver o resultado.</p>
        )}
      </Card>
    </div>
  );
}
