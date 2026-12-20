import { useState } from "react";
import SayButton from "../components/SayButton";
import { useRoute } from "../router";
import { today } from "../lib/dates";
import { dueCards, newCard, review } from "../lib/srs";
import type { Grade } from "../lib/types";
import { useStore } from "../store";

const GRADES: { id: Grade; label: string }[] = [
  { id: "again", label: "De novo" },
  { id: "hard", label: "Difícil" },
  { id: "good", label: "Bom" },
  { id: "easy", label: "Fácil" },
];

export default function Revisao() {
  const { params } = useRoute();
  const tab = params.get("tab") === "caderno" ? "caderno" : "revisar";
  return (
    <>
      <div className="tabs" role="tablist">
        <a role="tab" href="#/revisao" aria-selected={tab === "revisar"} className={tab === "revisar" ? "tab on" : "tab"}>Revisar</a>
        <a role="tab" href="#/revisao?tab=caderno" aria-selected={tab === "caderno"} className={tab === "caderno" ? "tab on" : "tab"}>Caderno de erros</a>
      </div>
      {tab === "revisar" ? <Review /> : <Notebook />}
    </>
  );
}

function Review() {
  const { state, update } = useStore();
  const [showBack, setShowBack] = useState(false);
  const due = dueCards(state.cards);
  const card = due[0];

  const grade = (g: Grade) => {
    update((s) => ({
      ...s,
      cards: s.cards.map((c) => (c.id === card.id ? review(c, g) : c)),
      reviews: [...s.reviews, { date: today(), cardId: card.id, grade: g }],
    }));
    setShowBack(false);
  };

  return (
    <section className="card">
      <div className="row between wrap">
        <h2>Revisão espaçada</h2>
        <span className="pill" data-testid="due-count">{due.length} para hoje</span>
      </div>
      {!card ? (
        <p>Nenhum cartão para hoje. Os cartões criados hoje voltam amanhã.</p>
      ) : (
        <div className="flashcard">
          <p className="front">{card.front}</p>
          {showBack ? (
            <>
              <hr />
              <p className="back">{card.back}</p>
              {card.note && <p className="small muted">{card.note}</p>}
              <SayButton text={card.back} />
              <div className="grades">
                {GRADES.map((g) => (
                  <button key={g.id} type="button" className={g.id === "again" ? "secondary" : ""} onClick={() => grade(g.id)}>{g.label}</button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setShowBack(true)}>Mostrar resposta</button>
          )}
        </div>
      )}
    </section>
  );
}

function Notebook() {
  const { state, update } = useStore();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const todayStr = today();
  const cards = [...state.cards].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const todays = cards.filter((c) => c.createdAt === todayStr);

  const add = () => {
    if (!front.trim() || !back.trim()) return;
    update((s) => ({ ...s, cards: [...s.cards, newCard(front.trim(), back.trim(), "Criado manualmente")] }));
    setFront("");
    setBack("");
  };

  return (
    <>
      <section className="card">
        <h2>Caderno de erros</h2>
        <p className="small muted">Os erros corrigidos no feedback da conversa viram cartões. Você também pode anotar à mão.</p>
        <p><strong>Hoje:</strong> {todays.length} cartão(ões) novo(s). Meta: 3 por dia.</p>
        <div className="form">
          <label htmlFor="nb-front">Frente (frase com erro ou contexto)</label>
          <input id="nb-front" value={front} onChange={(e) => setFront(e.target.value)} />
          <label htmlFor="nb-back">Verso (forma correta)</label>
          <input id="nb-back" value={back} onChange={(e) => setBack(e.target.value)} />
          <button type="button" onClick={add} disabled={!front.trim() || !back.trim()}>Adicionar cartão</button>
        </div>
      </section>
      <section className="card">
        <h3>Todos os cartões ({cards.length})</h3>
        <ul className="plain">
          {cards.map((c) => (
            <li key={c.id} className="nb-item">
              <div className="small muted">{c.front}</div>
              <div>{c.back}</div>
              <div className="row between wrap small muted">
                <span>Próxima revisão: {c.due} · intervalo {c.interval} dia(s)</span>
                <button type="button" className="tiny ghost" onClick={() => update((s) => ({ ...s, cards: s.cards.filter((x) => x.id !== c.id) }))}>Excluir</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
