import { useEffect, useRef, useState } from "react";
import MicButton from "../components/MicButton";
import { useCurrentTask } from "../hooks";
import { conversationSystemPrompt, friendlyError, getFeedback, streamReply } from "../lib/ai";
import { sameSentence } from "../lib/compare";
import { newCard } from "../lib/srs";
import { speak, stopSpeaking } from "../lib/speech";
import type { ChatTurn, Feedback, FeedbackError } from "../lib/types";
import { useStore } from "../store";

export default function Conversa() {
  const { state, chat, setChat } = useStore();
  const { task, level, rate } = useCurrentTask();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"" | "reply" | "feedback">("");
  const [partial, setPartial] = useState("");
  const [error, setError] = useState("");
  const [showExpr, setShowExpr] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const session = chat && chat.taskId === task.id ? chat : null;
  const turns = session?.turns ?? [];
  const userTurns = turns.filter((t) => t.role === "user").length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns.length, partial]);
  useEffect(() => () => stopSpeaking(), []);

  const ask = async (history: ChatTurn[]) => {
    setBusy("reply");
    setError("");
    setPartial("");
    try {
      const reply = await streamReply(state.settings, conversationSystemPrompt(task, level), history, setPartial);
      const next = [...history, { role: "assistant" as const, text: reply }];
      setChat({ taskId: task.id, turns: next, feedback: null });
      setPartial("");
      void speak(reply, state.settings.voiceURI, rate);
    } catch (e) {
      setError(friendlyError(e));
      setPartial("");
    } finally {
      setBusy("");
    }
  };

  const start = () => {
    setChat({ taskId: task.id, turns: [], feedback: null });
    void ask([]);
  };

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    stopSpeaking();
    const history = [...turns, { role: "user" as const, text: t }];
    setChat({ taskId: task.id, turns: history, feedback: null });
    setDraft("");
    void ask(history);
  };

  const feedback = async () => {
    setBusy("feedback");
    setError("");
    stopSpeaking();
    try {
      const fb = await getFeedback(state.settings, task, level, turns);
      setChat({ taskId: task.id, turns, feedback: fb });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <section className="card">
        <p className="eyebrow">Role-play · nível {level}</p>
        <h2>{task.title}</h2>
        <p className="muted small">{task.scenario}</p>
        <p className="small">A IA faz o papel de: <em>{task.aiRole}</em></p>
        <button type="button" className="ghost small" onClick={() => setShowExpr((v) => !v)}>
          {showExpr ? "Esconder" : "Ver"} expressões úteis
        </button>
        {showExpr && <ul className="small">{task.expressions.map((e) => <li key={e}>{e}</li>)}</ul>}
        {!state.settings.apiKey && (
          <p className="error small">Configure a sua chave da API em <a href="#/config">Configurações</a> para conversar.</p>
        )}
      </section>

      {!session ? (
        <section className="card">
          <p>A IA começa a conversa. Responda falando (botão do microfone) ou digitando. Ela não corrige durante a conversa; peça o feedback no fim.</p>
          <button type="button" onClick={start} disabled={!!busy}>Começar conversa</button>
        </section>
      ) : (
        <section className="card chat" aria-live="polite">
          {turns.map((t, i) => (
            <div key={i} className={`bubble ${t.role}`} data-testid={`turn-${t.role}`}>
              {t.text}
              {t.role === "assistant" && (
                <button type="button" className="ghost tiny" aria-label="Ouvir de novo" onClick={() => void speak(t.text, state.settings.voiceURI, rate)}>▶</button>
              )}
            </div>
          ))}
          {busy === "reply" && <div className="bubble assistant typing">{partial || "…"}</div>}
          <div ref={endRef} />
          {!session.feedback && (
            <>
              <div className="composer">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Fale ou digite em inglês…"
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  aria-label="Sua resposta"
                />
                <div className="row gap wrap">
                  <MicButton
                    disabled={!!busy}
                    onStart={() => stopSpeaking()}
                    onInterim={setDraft}
                    onResult={(t) => (t ? send(t) : undefined)}
                    onError={setError}
                  />
                  <button type="button" onClick={() => send(draft)} disabled={!!busy || !draft.trim()}>Enviar</button>
                  <button type="button" className="secondary" onClick={feedback} disabled={!!busy || userTurns === 0}>
                    {busy === "feedback" ? "Gerando feedback…" : "Feedback"}
                  </button>
                </div>
                <p className="small muted">{userTurns} fala(s) sua(s). Meta: pelo menos 10 trocas antes do feedback.</p>
              </div>
            </>
          )}
        </section>
      )}

      {error && <p className="error">{error}</p>}
      {session?.feedback && <FeedbackView feedback={session.feedback} onRestart={start} />}
    </>
  );
}

function FeedbackView({ feedback, onRestart }: { feedback: Feedback; onRestart: () => void }) {
  const { update } = useStore();
  const [added, setAdded] = useState<Set<string>>(new Set());

  const addCard = (key: string, front: string, back: string, note: string) => {
    update((s) => ({ ...s, cards: [...s.cards, newCard(front, back, note)] }));
    setAdded((a) => new Set(a).add(key));
  };

  return (
    <section className="card" data-testid="feedback">
      <h2>Feedback</h2>
      {feedback.errors.length === 0 && <p>Nenhum erro importante. Muito bem!</p>}
      {feedback.errors.map((err, i) => (
        <ErrorItem
          key={i}
          index={i}
          err={err}
          added={added.has(`e${i}`)}
          onAdd={() => addCard(`e${i}`, `${err.said}\n(${err.hint})`, err.correct, err.explanation)}
        />
      ))}

      {feedback.expressions.length > 0 && (
        <>
          <h3>Expressões mais naturais</h3>
          <ul className="plain">
            {feedback.expressions.map((x, i) => (
              <li key={i} className="row between wrap gap">
                <span>
                  <s className="muted">{x.instead_of}</s> → <strong>{x.natural}</strong>
                </span>
                <button type="button" className="small ghost" disabled={added.has(`x${i}`)} onClick={() => addCard(`x${i}`, x.instead_of, x.natural, "Expressão mais natural")}>
                  {added.has(`x${i}`) ? "Cartão criado" : "Criar cartão"}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Ponto forte</h3>
      <p>{feedback.strength}</p>
      <button type="button" onClick={onRestart}>Nova conversa</button>
    </section>
  );
}

function ErrorItem({ err, index, added, onAdd }: { err: FeedbackError; index: number; added: boolean; onAdd: () => void }) {
  const [attempt, setAttempt] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [checked, setChecked] = useState<boolean | null>(null);

  return (
    <div className="error-item" data-testid={`error-${index}`}>
      <p className="small muted">Você disse:</p>
      <p className="said">“{err.said}”</p>
      <p className="hint">💡 {err.hint}</p>
      {!revealed ? (
        <>
          <label className="small" htmlFor={`attempt-${index}`}>Tente corrigir você mesmo:</label>
          <input id={`attempt-${index}`} value={attempt} onChange={(e) => setAttempt(e.target.value)} placeholder="Escreva ou fale a frase corrigida" />
          <div className="row gap wrap">
            <MicButton label="Falar" onInterim={setAttempt} onResult={(t) => t && setAttempt(t)} />
            <button
              type="button"
              disabled={!attempt.trim()}
              onClick={() => {
                setChecked(sameSentence(attempt, err.correct));
                setRevealed(true);
              }}
            >
              Verificar
            </button>
            <button type="button" className="ghost" onClick={() => setRevealed(true)}>Mostrar resposta</button>
          </div>
        </>
      ) : (
        <>
          {checked === true && <p className="success">Exatamente isso!</p>}
          {checked === false && <p className="small">Sua tentativa: “{attempt}”</p>}
          <p className="correct">✔ {err.correct}</p>
          <p className="small">{err.explanation}</p>
          <button type="button" className="small" onClick={onAdd} disabled={added}>{added ? "Cartão criado" : "Criar cartão"}</button>
        </>
      )}
    </div>
  );
}
