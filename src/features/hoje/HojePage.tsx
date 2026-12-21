import { useState } from "react";
import { useCurrentTask } from "../../app/hooks";
import { BLOCKS, useStore, type BlockDef, type BlockStatus } from "../../app/store";
import { streak } from "../../lib/progress";
import { elapsedOf, totalElapsed } from "../../lib/session";
import { dueCards } from "../../lib/srs";
import { Button, Callout, Card, CardHead, Chip, En, Icon, LargeTitle, LinkButton, Segments } from "../../ui";

function minutes(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const STATUS_LABEL: Record<BlockStatus, string> = {
  pending: "A fazer",
  running: "Em andamento",
  paused: "Pausado",
  done: "Concluído",
  skipped: "Pulado",
};

function today(): string {
  return new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

export default function HojePage() {
  const { state, run, now, finishSession, resetSession } = useStore();
  const { task, phase } = useCurrentTask();
  const due = dueCards(state.cards).length;
  const days = streak(state.sessions);
  const total = state.settings.dailyMinutes;
  const spent = totalElapsed(run, now);
  const date = today();

  const parts = BLOCKS.map((b) => {
    const st = run.status[b.id];
    const state: "done" | "now" | "skipped" | "pending" = st === "done" ? "done" : st === "skipped" ? "skipped" : st === "running" || st === "paused" ? "now" : "pending";
    return { weight: b.share, state };
  });

  return (
    <div className="screen">
      <LargeTitle
        title="Hoje"
        subtitle={`${date.charAt(0).toUpperCase()}${date.slice(1)}.${days > 0 ? ` ${days === 1 ? "1 dia seguido" : `${days} dias seguidos`}.` : ""}`}
      />

      {!state.profile.diagnosedAt && (
        <Callout tone="info" title="Comece pelo diagnóstico">
          <p>Ele mede o seu nível de compreensão e de fala e escolhe a fase certa.</p>
          <p>
            <a href="#/diagnostico">Fazer diagnóstico</a>
          </p>
        </Callout>
      )}

      <Card>
        <p className="meta">Tarefa da semana, fase {phase.id}</p>
        <h2 className="card-title">{task.title}</h2>
        <En>{task.scenario}</En>
        <LinkButton href="#/conversa" icon="mic" block>
          Praticar conversa
        </LinkButton>
        <div className="row-wrap">
          {due > 0 && <Chip icon="cards">{due === 1 ? "1 cartão para hoje" : `${due} cartões para hoje`}</Chip>}
          {days > 0 && <Chip icon="flame">{days === 1 ? "1 dia seguido" : `${days} dias seguidos`}</Chip>}
        </div>
      </Card>

      <Card>
        <CardHead title="Sessão de hoje" aside={`${Math.floor(spent / 60)} de ${total} min`} />
        <Segments parts={parts} label={`Progresso da sessão: ${parts.filter((p) => p.state === "done").length} de ${parts.length} etapas concluídas`} />
        {run.finished && <Callout tone="correct" title="Sessão registrada" role="status">Bom trabalho. Volte amanhã para manter a sequência.</Callout>}
        <ol className="steps">
          {BLOCKS.map((b, i) => (
            <Step key={b.id} block={b} index={i} target={Math.round(b.share * total * 60)} inputTip={b.id === "input" ? task.inputTip : undefined} />
          ))}
        </ol>
        {!run.finished ? (
          <Button block variant="secondary" onClick={finishSession} disabled={spent === 0}>
            Concluir sessão
          </Button>
        ) : (
          <Button block variant="quiet" onClick={resetSession}>
            Nova sessão
          </Button>
        )}
        <p className="meta">Sem tempo? Mantenha a conversa com IA: falar é o que mais pesa no objetivo.</p>
      </Card>
    </div>
  );
}

function Step({ block, index, target, inputTip }: { block: BlockDef; index: number; target: number; inputTip?: string }) {
  const { run, now, setBlock } = useStore();
  const st = run.status[block.id];
  const active = st === "running" || st === "paused";
  const [open, setOpen] = useState(false);
  const expanded = !run.finished && (active || open) && st !== "done" && st !== "skipped";

  return (
    <li className={`step ${st}`} data-testid={`block-${block.id}`}>
      <button type="button" className="step-row" onClick={() => setOpen((v) => !v)} aria-expanded={expanded}>
        <span className={`step-dot ${st}`} aria-hidden="true">
          {st === "done" ? <Icon name="check" size={16} /> : st === "skipped" ? <Icon name="x" size={14} /> : index + 1}
        </span>
        <span className="step-text">
          <span className="step-name">{block.title}</span>
          <span className="step-meta">
            <span className="step-status">{STATUS_LABEL[st]}</span>, {minutes(elapsedOf(run, block.id, now))} de {minutes(target)}
          </span>
        </span>
        <Icon name="chev" size={20} />
      </button>
      {expanded && (
        <div className="step-panel">
          <p className="meta">{block.description}</p>
          {inputTip && (
            <p className="meta">
              Busque: <span lang="en">“{inputTip}”</span>
            </p>
          )}
          <div className="btn-row">
            {st === "running" ? (
              <Button size="sm" onClick={() => setBlock(block.id, "paused")}>Pausar</Button>
            ) : (
              <Button size="sm" onClick={() => setBlock(block.id, "running")}>{st === "paused" ? "Continuar" : "Iniciar"}</Button>
            )}
            {st !== "pending" && (
              <Button size="sm" variant="secondary" onClick={() => setBlock(block.id, "done")}>Concluir</Button>
            )}
            <Button size="sm" variant="quiet" onClick={() => setBlock(block.id, "skipped")}>Pular</Button>
            <a className="btn btn-quiet btn-sm" href={block.route}>Abrir</a>
          </div>
        </div>
      )}
    </li>
  );
}
