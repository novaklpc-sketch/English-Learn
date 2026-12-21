import { useEffect, useRef, useState } from "react";
import { useCurrentTask } from "../../app/hooks";
import { useStore } from "../../app/store";
import { conversationSystemPrompt, friendlyError, getFeedback, streamReply } from "../../lib/ai";
import { primeSpeech, speak, stopSpeaking } from "../../lib/speech";
import type { ChatTurn } from "../../lib/types";
import { Button, Callout, Card, Disclosure, En, Icon, MicButton, TopBar } from "../../ui";
import FeedbackView from "./FeedbackView";

const GOAL = 10;

export default function ConversaPage() {
  const { state, chat, setChat } = useStore();
  const { task, level, rate } = useCurrentTask();
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState<"" | "reply" | "feedback">("");
  const [partial, setPartial] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const session = chat && chat.taskId === task.id ? chat : null;
  const turns = session?.turns ?? [];
  const userTurns = turns.filter((t) => t.role === "user").length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns.length, partial, listening]);
  useEffect(() => () => stopSpeaking(), []);

  const ask = async (history: ChatTurn[]) => {
    setBusy("reply");
    setError("");
    setPartial("");
    try {
      const reply = await streamReply(state.settings, conversationSystemPrompt(task, level), history, setPartial);
      setChat({ taskId: task.id, turns: [...history, { role: "assistant", text: reply }], feedback: null });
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
    primeSpeech();
    setChat({ taskId: task.id, turns: [], feedback: null });
    void ask([]);
  };

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    primeSpeech();
    stopSpeaking();
    const history: ChatTurn[] = [...turns, { role: "user", text: t }];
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

  if (session?.feedback) {
    return <FeedbackView feedback={session.feedback} onRestart={start} onBack={() => setChat({ ...session, feedback: null })} />;
  }

  const firstName = task.aiRole.split(",")[0];

  return (
    <div className="screen conversa">
      <TopBar
        title={task.title}
        subtitle={`Nível ${level}`}
        action={
          session ? (
            <Button variant="quiet" size="sm" onClick={feedback} disabled={!!busy || userTurns === 0}>
              {busy === "feedback" ? "Gerando…" : "Feedback"}
            </Button>
          ) : undefined
        }
      />

      {!state.settings.apiKey && (
        <Callout tone="error" title="Falta a chave da API">
          <p>
            Cole a sua chave em <a href="#/config">Configurações</a> para conversar.
          </p>
        </Callout>
      )}

      {!session ? (
        <Card>
          <p className="meta">Cenário</p>
          <En>{task.scenario}</En>
          <p className="meta">A IA faz o papel de: <span lang="en">{firstName}</span>.</p>
          <Disclosure summary="Expressões úteis">
            <ul className="plain-list">
              {task.expressions.map((e) => (
                <li key={e}>
                  <En size="sm" as="span">{e}</En>
                </li>
              ))}
            </ul>
          </Disclosure>
          <p className="meta">A IA começa. Responda falando ou digitando. Ela não corrige durante a conversa; peça o feedback no fim.</p>
          <Button block icon="chat" onClick={start} disabled={!!busy}>
            Começar conversa
          </Button>
        </Card>
      ) : (
        <>
          <Disclosure summary="Cenário e expressões úteis">
            <En size="sm">{task.scenario}</En>
            <ul className="plain-list expr-list">
              {task.expressions.map((e) => (
                <li key={e}>
                  <En size="sm" as="span">{e}</En>
                </li>
              ))}
            </ul>
          </Disclosure>
          <div className="bubbles" aria-live="polite">
            {turns.map((t, i) => (
              <div key={i} className={`bubble ${t.role}`} data-testid={`turn-${t.role}`}>
                <En as="div">{t.text}</En>
                {t.role === "assistant" && (
                  <button type="button" className="replay" onClick={() => void speak(t.text, state.settings.voiceURI, rate)}>
                    <Icon name="play" size={12} /> Ouvir de novo
                  </button>
                )}
              </div>
            ))}
            {busy === "reply" && (
              <div className="bubble assistant typing" aria-label="A IA está respondendo">
                <En as="div">{partial || "…"}</En>
              </div>
            )}
            {listening && (
              <div className="bubble user listening">
                <En as="div">{draft || "Ouvindo…"}</En>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </>
      )}

      {error && <Callout tone="error" title="Não deu certo" role="alert">{error}</Callout>}

      {session && (
        <div className="composer">
          {typing ? (
            <div className="composer-text">
              <textarea
                className="input en"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Escreva em inglês…"
                rows={2}
                aria-label="Sua resposta"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
              />
              <div className="composer-actions">
                <Button variant="quiet" size="sm" icon="mic" onClick={() => setTyping(false)}>Falar</Button>
                <Button size="sm" icon="send" onClick={() => send(draft)} disabled={!!busy || !draft.trim()}>Enviar</Button>
              </div>
            </div>
          ) : (
            <div className="composer-voice">
              <Button variant="quiet" size="sm" icon="keyboard" onClick={() => setTyping(true)}>Digitar</Button>
              <MicButton
                size="lg"
                disabled={!!busy}
                onStart={() => {
                  primeSpeech();
                  stopSpeaking();
                }}
                onInterim={setDraft}
                onListeningChange={setListening}
                onResult={(t) => (t ? send(t) : setDraft(""))}
                onError={setError}
              />
              <span className="composer-count">{Math.min(userTurns, GOAL)} de {GOAL} trocas</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
