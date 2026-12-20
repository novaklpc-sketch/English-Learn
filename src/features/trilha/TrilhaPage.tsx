import { useCurrentTask } from "../../app/hooks";
import { useStore } from "../../app/store";
import { PHASES, tasksForPhase } from "../../data/tasks";
import { today } from "../../lib/dates";
import type { PhaseId } from "../../lib/types";
import { Button, Card, Chip, Disclosure, En, Segmented, TopBar } from "../../ui";

export default function TrilhaPage() {
  const { state, update } = useStore();
  const { task: current } = useCurrentTask();
  const phaseId = state.track.phase;
  const phase = PHASES.find((p) => p.id === phaseId)!;
  const tasks = tasksForPhase(phaseId);

  const setPhase = (p: PhaseId) => update((s) => ({ ...s, track: { phase: p, taskIndex: 0, taskStartedAt: today() } }));
  const setTask = (i: number) => update((s) => ({ ...s, track: { ...s.track, taskIndex: i, taskStartedAt: today() } }));

  return (
    <div className="screen">
      <TopBar title="Trilha" back="#/mais" />
      <Segmented<string>
        label="Fases"
        items={PHASES.map((p) => ({ id: String(p.id), label: `Fase ${p.id}` }))}
        value={String(phaseId)}
        onChange={(v) => setPhase(Number(v) as PhaseId)}
      />

      <Card>
        <p className="meta">{phase.range}</p>
        <h2 className="card-title">{phase.name}</h2>
        <p>{phase.goal}</p>
        <Disclosure summary="Critério para passar de fase">
          <ul className="criteria">
            {phase.exitCriteria.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </Disclosure>
        <p className="meta">A tarefa avança sozinha a cada 7 dias. Depois da última, a fase recomeça para você repetir com mais detalhe e velocidade.</p>
      </Card>

      <Card variant="flat">
        <p className="meta">Para ouvir nesta semana, busque no YouTube ou no seu app de podcasts:</p>
        <En>“{current.inputTip}”</En>
      </Card>

      <ol className="task-list">
        {tasks.map((t, i) => {
          const isCurrent = t.id === current.id;
          return (
            <li key={t.id} className="task" data-testid={`task-${t.id}`}>
              <Card variant={isCurrent ? "accent" : undefined}>
                <div className="card-head">
                  <span className="meta">{t.month}</span>
                  {isCurrent ? (
                    <Chip tone="action">Semana atual</Chip>
                  ) : (
                    <Button size="sm" variant="quiet" onClick={() => setTask(i)}>
                      Usar esta tarefa
                    </Button>
                  )}
                </div>
                <h3 className="card-title">{t.title}</h3>
                <En size="sm">{t.scenario}</En>
                <Disclosure summary="10 expressões úteis">
                  <ul className="plain-list">
                    {t.expressions.map((e) => (
                      <li key={e}>
                        <En size="sm" as="span">{e}</En>
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
