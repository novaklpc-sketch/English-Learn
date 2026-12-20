import { useCurrentTask } from "../hooks";
import { dueCards } from "../lib/srs";
import { streak } from "../lib/progress";
import { BLOCKS, useStore, type BlockId } from "../store";

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const STATUS_LABEL = { pending: "A fazer", running: "Em andamento", paused: "Pausado", done: "Concluído", skipped: "Pulado" };

export default function Home() {
  const { state, run, setBlock, finishSession, resetSession } = useStore();
  const { task, phase } = useCurrentTask();
  const due = dueCards(state.cards).length;
  const total = state.settings.dailyMinutes;
  const spent = Object.values(run.elapsed).reduce((a, b) => a + b, 0);

  const target = (id: BlockId) => Math.round(BLOCKS.find((b) => b.id === id)!.share * total * 60);

  return (
    <>
      {!state.profile.diagnosedAt && (
        <section className="card highlight">
          <h2>Comece pelo diagnóstico</h2>
          <p>Descubra o seu nível de compreensão e de fala para o app escolher a fase certa.</p>
          <a className="button" href="#/diagnostico">Fazer diagnóstico</a>
        </section>
      )}

      <section className="card">
        <p className="eyebrow">{phase.name} · {phase.range}</p>
        <h2>Tarefa da semana: {task.title}</h2>
        <p className="muted">{task.scenario}</p>
        <div className="row gap wrap">
          <a className="button" href="#/conversa">Praticar conversa</a>
          <span className="pill">🔥 {streak(state.sessions)} dia(s) seguidos</span>
          <span className="pill">🗂 {due} cartão(ões) para hoje</span>
        </div>
      </section>

      <section className="card">
        <div className="row between wrap">
          <h2>Sessão de hoje</h2>
          <span className="muted">{fmt(spent)} de {total} min</span>
        </div>
        {run.finished && <p className="success">Sessão registrada. Bom trabalho!</p>}
        <ol className="blocks">
          {BLOCKS.map((b) => {
            const st = run.status[b.id];
            return (
              <li key={b.id} className={`block ${st}`} data-testid={`block-${b.id}`}>
                <div className="row between wrap">
                  <strong>{b.title}</strong>
                  <span className="mono">{fmt(run.elapsed[b.id])} / {fmt(target(b.id))}</span>
                </div>
                <p className="small muted">{b.description}</p>
                <div className="row gap wrap">
                  <span className="small status">{STATUS_LABEL[st]}</span>
                  {!run.finished && st !== "done" && st !== "skipped" && (
                    <>
                      {st === "running" ? (
                        <button type="button" className="small" onClick={() => setBlock(b.id, "paused")}>Pausar</button>
                      ) : (
                        <button type="button" className="small" onClick={() => setBlock(b.id, "running")}>
                          {st === "paused" ? "Continuar" : "Iniciar"}
                        </button>
                      )}
                      <button type="button" className="small ghost" onClick={() => setBlock(b.id, "skipped")}>Pular</button>
                      {st !== "pending" && (
                        <button type="button" className="small ghost" onClick={() => setBlock(b.id, "done")}>Concluir</button>
                      )}
                      <a className="small" href={b.route}>Abrir</a>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="row gap">
          {!run.finished ? (
            <button type="button" onClick={finishSession} disabled={spent === 0}>Concluir sessão</button>
          ) : (
            <button type="button" className="ghost" onClick={resetSession}>Nova sessão</button>
          )}
        </div>
        <p className="small muted">Sem tempo? Mantenha a conversa com IA. Falar é o que mais pesa no objetivo.</p>
      </section>
    </>
  );
}
