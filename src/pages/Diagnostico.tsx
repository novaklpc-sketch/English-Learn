import { useEffect, useRef, useState } from "react";
import MicButton from "../components/MicButton";
import { phaseById } from "../data/tasks";
import { assessSpeaking, friendlyError } from "../lib/ai";
import { today } from "../lib/dates";
import { efsetToCefr, lowerLevel, phaseForLevel } from "../lib/state";
import type { Cefr, SpeakingAssessment } from "../lib/types";
import { go } from "../router";
import { useStore } from "../store";

const LEVELS: Cefr[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const QUESTION = "Tell me about your job and a challenge you faced recently.";

export default function Diagnostico() {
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
    <>
      <section className="card">
        <h2>Diagnóstico</h2>
        <p className="small muted">Refaça a cada 3 meses para acompanhar a evolução.</p>
        <h3>1. Compreensão (leitura e escuta)</h3>
        <p>
          Faça o <a href="https://efset.org/ef-set-50" target="_blank" rel="noreferrer">EF SET de 50 minutos</a> (gratuito). Depois informe a nota ou o nível que ele mostrou.
        </p>
        <div className="row gap wrap">
          <label className="field">
            Nota (0 a 100)
            <input type="number" min={0} max={100} value={score} onChange={(e) => onScore(e.target.value)} />
          </label>
          <label className="field">
            Nível CEFR
            <select value={comp} onChange={(e) => setComp(e.target.value as Cefr)}>
              <option value="">Escolha</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className="card">
        <h3>2. Fala (2 minutos, sem preparar)</h3>
        <p>Responda em voz alta: <strong>“{QUESTION}”</strong></p>
        <div className="row gap wrap">
          <MicButton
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
          {recording && <span className={elapsed >= 120 ? "success" : "mono"}>{elapsed}s {elapsed >= 120 ? "· pode parar" : "/ 120s"}</span>}
        </div>
        <label className="field">
          Transcrição (pode colar ou corrigir erros de reconhecimento, mas não os seus)
          <textarea rows={5} value={transcript} onChange={(e) => setTranscript(e.target.value)} />
        </label>
        <button type="button" onClick={evaluate} disabled={busy || transcript.trim().split(/\s+/).length < 15}>
          {busy ? "Avaliando…" : "Avaliar minha fala com IA"}
        </button>
        {error && <p className="error">{error}</p>}
        {assessment && (
          <div className="assessment" data-testid="assessment">
            <table>
              <tbody>
                <tr><th>Repertório</th><td>{assessment.range}</td></tr>
                <tr><th>Correção</th><td>{assessment.accuracy}</td></tr>
                <tr><th>Fluência</th><td>{assessment.fluency}</td></tr>
                <tr><th>Coerência</th><td>{assessment.coherence}</td></tr>
                <tr><th>Geral</th><td><strong>{assessment.overall}</strong></td></tr>
              </tbody>
            </table>
            <p className="small"><strong>O que mais faria seu nível subir:</strong></p>
            <ul className="small">{assessment.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        )}
      </section>

      <section className="card" data-testid="result">
        <h3>3. Resultado</h3>
        {entry && phase ? (
          <>
            <p>Compreensão: <strong>{comp}</strong> · Fala: <strong>{assessment!.overall}</strong></p>
            <p>Nível de entrada (o menor dos dois): <strong>{entry}</strong></p>
            <p>Fase atribuída: <strong>{phaseById(phase).name}</strong></p>
            <button type="button" onClick={apply}>Aplicar e começar</button>
          </>
        ) : (
          <p className="muted">Preencha a compreensão e avalie a fala para ver o resultado.</p>
        )}
      </section>
    </>
  );
}
