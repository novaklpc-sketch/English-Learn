import { useState } from "react";
import { useStore } from "../../app/store";
import { sameSentence } from "../../lib/compare";
import { newCard } from "../../lib/srs";
import type { Feedback, FeedbackError } from "../../lib/types";
import { Button, Callout, Card, En, Field, MicButton, TopBar } from "../../ui";

/** Feedback de um erro por vez: o aluno tenta corrigir antes de ver a resposta. */
export default function FeedbackView({ feedback, onRestart, onBack }: { feedback: Feedback; onRestart: () => void; onBack: () => void }) {
  const { update } = useStore();
  const [added, setAdded] = useState<Set<string>>(new Set());
  const total = feedback.errors.length;
  const [step, setStep] = useState(0);
  const onSummary = step >= total;

  const addCard = (key: string, front: string, back: string, note: string) => {
    update((s) => ({ ...s, cards: [...s.cards, newCard(front, back, note)] }));
    setAdded((a) => new Set(a).add(key));
  };

  return (
    <div className="screen" data-testid="feedback">
      <TopBar
        title="Feedback"
        subtitle={onSummary ? "Resumo" : `Erro ${step + 1} de ${total}`}
        action={
          <Button variant="quiet" size="sm" onClick={onBack}>
            Conversa
          </Button>
        }
      />

      {!onSummary && (
        <ErrorStep
          key={step}
          index={step}
          err={feedback.errors[step]}
          added={added.has(`e${step}`)}
          onAdd={() => {
            const e = feedback.errors[step];
            addCard(`e${step}`, `${e.said}\n(${e.hint})`, e.correct, e.explanation);
          }}
          onNext={() => setStep((s) => s + 1)}
          last={step === total - 1}
        />
      )}

      {onSummary && (
        <>
          {total === 0 && <Callout tone="correct" title="Nenhum erro importante">Muito bem. Tente uma conversa mais longa ou a próxima tarefa.</Callout>}
          {feedback.expressions.length > 0 && (
            <Card>
              <h2 className="card-title">Expressões mais naturais</h2>
              <ul className="plain-list">
                {feedback.expressions.map((x, i) => (
                  <li key={i} className="expr">
                    <div>
                      <En size="sm" as="div">
                        <span className="expr-before">{x.instead_of}</span>
                      </En>
                      <En as="div">{x.natural}</En>
                    </div>
                    <Button variant="secondary" size="sm" disabled={added.has(`x${i}`)} onClick={() => addCard(`x${i}`, x.instead_of, x.natural, "Expressão mais natural")}>
                      {added.has(`x${i}`) ? "Cartão criado" : "Criar cartão"}
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card variant="flat">
            <p className="meta">Ponto forte</p>
            <p>{feedback.strength}</p>
          </Card>
          <Button block icon="chat" onClick={onRestart}>
            Nova conversa
          </Button>
        </>
      )}
    </div>
  );
}

function ErrorStep({ err, index, added, onAdd, onNext, last }: { err: FeedbackError; index: number; added: boolean; onAdd: () => void; onNext: () => void; last: boolean }) {
  const [attempt, setAttempt] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [checked, setChecked] = useState<boolean | null>(null);

  return (
    <Card data-testid={`error-${index}`}>
      <p className="meta">Você disse</p>
      <En>
        <span className="said">{err.said}</span>
      </En>
      <Callout tone="hint">
        <En size="sm">{err.hint}</En>
      </Callout>

      {!revealed ? (
        <>
          <Field label="Tente corrigir você mesmo:" htmlFor={`attempt-${index}`}>
            <input id={`attempt-${index}`} className="input en" value={attempt} onChange={(e) => setAttempt(e.target.value)} placeholder="Escreva ou fale a frase corrigida" autoComplete="off" />
          </Field>
          <div className="btn-row">
            <MicButton label="Falar" onInterim={setAttempt} onResult={(t) => t && setAttempt(t)} />
            <Button
              disabled={!attempt.trim()}
              onClick={() => {
                setChecked(sameSentence(attempt, err.correct));
                setRevealed(true);
              }}
            >
              Verificar
            </Button>
          </div>
          <Button variant="quiet" size="sm" onClick={() => setRevealed(true)}>
            Mostrar resposta
          </Button>
        </>
      ) : (
        <>
          {checked === false && (
            <p className="meta">
              Sua tentativa: <span lang="en">“{attempt}”</span>
            </p>
          )}
          <Callout tone="correct" title={checked ? "Exatamente isso!" : "Forma correta"}>
            <En>{err.correct}</En>
            <p className="callout-note">{err.explanation}</p>
          </Callout>
          <div className="btn-row">
            <Button variant="secondary" onClick={onAdd} disabled={added}>
              {added ? "Cartão criado" : "Criar cartão"}
            </Button>
            <Button onClick={onNext}>{last ? "Ver resumo" : "Próximo erro"}</Button>
          </div>
        </>
      )}
    </Card>
  );
}
