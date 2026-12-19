import { PHASES, tasksForPhase } from "../data/tasks";
import { today } from "../lib/dates";
import type { PhaseId } from "../lib/types";
import { useCurrentTask } from "../hooks";
import { useStore } from "../store";

export default function Trilha() {
  const { state, update } = useStore();
  const { task: current } = useCurrentTask();
  const phase = state.track.phase;
  const tasks = tasksForPhase(phase);

  const setPhase = (p: PhaseId) => update((s) => ({ ...s, track: { phase: p, taskIndex: 0, taskStartedAt: today() } }));
  const setTask = (i: number) => update((s) => ({ ...s, track: { ...s.track, taskIndex: i, taskStartedAt: today() } }));

  return (
    <>
      <section className="card">
        <h2>Trilha de tarefas</h2>
        <p className="muted small">A tarefa avança sozinha a cada 7 dias. Depois da última, a fase recomeça para você repetir com mais detalhe e velocidade.</p>
        <div className="tabs" role="tablist">
          {PHASES.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={phase === p.id} className={phase === p.id ? "tab on" : "tab"} onClick={() => setPhase(p.id)}>
              Fase {p.id}
            </button>
          ))}
        </div>
        {PHASES.filter((p) => p.id === phase).map((p) => (
          <div key={p.id}>
            <h3>{p.name} ({p.range})</h3>
            <p>{p.goal}</p>
            <p className="small"><strong>Critério de saída:</strong></p>
            <ul className="small">{p.exitCriteria.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        ))}
      </section>

      <section className="card">
        <h3>Input da semana</h3>
        <p className="small">Busque no YouTube ou no seu app de podcasts: <strong>“{current.inputTip}”</strong>. Assista sem legenda em português; use legenda em inglês se precisar. Anote 10 expressões úteis.</p>
      </section>

      <ol className="tasks">
        {tasks.map((t, i) => (
          <li key={t.id} className={t.id === current.id ? "card task current" : "card task"} data-testid={`task-${t.id}`}>
            <div className="row between wrap">
              <span className="eyebrow">{t.month}</span>
              {t.id === current.id ? <span className="pill">Semana atual</span> : (
                <button type="button" className="small ghost" onClick={() => setTask(i)}>Usar esta tarefa</button>
              )}
            </div>
            <h3>{t.title}</h3>
            <p className="small muted">{t.scenario}</p>
            <details>
              <summary className="small">10 expressões úteis</summary>
              <ul className="small">{t.expressions.map((e) => <li key={e}>{e}</li>)}</ul>
            </details>
          </li>
        ))}
      </ol>
    </>
  );
}
