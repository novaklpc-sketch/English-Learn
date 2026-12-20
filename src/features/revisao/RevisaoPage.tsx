import { useState } from "react";
import { useRoute } from "../../app/router";
import { useStore } from "../../app/store";
import { today } from "../../lib/dates";
import { dueCards, newCard, review } from "../../lib/srs";
import type { Grade } from "../../lib/types";
import { Button, Card, CardHead, Chip, Empty, En, Field, IconButton, LargeTitle, SayButton, Segmented } from "../../ui";

const GRADES: { id: Grade; label: string; variant: "secondary" | "primary" }[] = [
  { id: "again", label: "De novo", variant: "secondary" },
  { id: "hard", label: "Difícil", variant: "secondary" },
  { id: "good", label: "Bom", variant: "primary" },
  { id: "easy", label: "Fácil", variant: "secondary" },
];

type Tab = "revisar" | "caderno";

export default function RevisaoPage() {
  const { params } = useRoute();
  const tab: Tab = params.get("tab") === "caderno" ? "caderno" : "revisar";
  return (
    <div className="screen">
      <LargeTitle title="Revisão" />
      <Segmented<Tab>
        label="Seções da revisão"
        items={[
          { id: "revisar", label: "Revisar" },
          { id: "caderno", label: "Caderno de erros" },
        ]}
        value={tab}
        hrefFor={(t) => (t === "caderno" ? "#/revisao?tab=caderno" : "#/revisao")}
      />
      {tab === "revisar" ? <Review /> : <Notebook />}
    </div>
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
    <Card>
      <CardHead title="Cartões de hoje" aside={<Chip tone={due.length ? "action" : undefined}><span data-testid="due-count">{due.length} para hoje</span></Chip>} />
      {!card ? (
        <Empty title="Nada para revisar agora">Os cartões criados hoje voltam amanhã.</Empty>
      ) : (
        <div className="flashcard">
          <En as="div">
            <span className="flash-front">{card.front}</span>
          </En>
          {showBack ? (
            <>
              <hr />
              <En as="div">
                <strong className="flash-back">{card.back}</strong>
              </En>
              {card.note && <p className="meta">{card.note}</p>}
              <SayButton text={card.back} />
              <div className="grades">
                {GRADES.map((g) => (
                  <Button key={g.id} variant={g.variant} size="sm" onClick={() => grade(g.id)}>
                    {g.label}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <Button block onClick={() => setShowBack(true)}>
              Mostrar resposta
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

function Notebook() {
  const { state, update } = useStore();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const todayStr = today();
  const cards = [...state.cards].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const todays = cards.filter((c) => c.createdAt === todayStr).length;

  const add = () => {
    if (!front.trim() || !back.trim()) return;
    update((s) => ({ ...s, cards: [...s.cards, newCard(front.trim(), back.trim(), "Criado manualmente")] }));
    setFront("");
    setBack("");
  };

  return (
    <>
      <Card>
        <CardHead title="Anotar um erro" aside={`Hoje: ${todays} de 3`} />
        <p className="meta">Os erros corrigidos no feedback da conversa viram cartões sozinhos. Aqui você anota à mão.</p>
        <Field label="Frente (frase com erro ou contexto)">
          <input className="input en" value={front} onChange={(e) => setFront(e.target.value)} />
        </Field>
        <Field label="Verso (forma correta)">
          <input className="input en" value={back} onChange={(e) => setBack(e.target.value)} />
        </Field>
        <Button block icon="plus" onClick={add} disabled={!front.trim() || !back.trim()}>
          Adicionar cartão
        </Button>
      </Card>
      <Card>
        <CardHead title={`Todos os cartões (${cards.length})`} />
        {cards.length === 0 ? (
          <Empty title="Caderno vazio">Faça uma conversa e peça o feedback para criar os primeiros cartões.</Empty>
        ) : (
          <ul className="plain-list notebook">
            {cards.map((c) => (
              <li key={c.id} className="nb-item">
                <div className="nb-text">
                  <En size="sm" as="div">
                    <span className="nb-front">{c.front}</span>
                  </En>
                  <En size="sm" as="div">{c.back}</En>
                  <span className="meta">Próxima revisão em {c.due.split("-").reverse().join("/")}</span>
                </div>
                <IconButton icon="trash" label="Excluir cartão" onClick={() => update((s) => ({ ...s, cards: s.cards.filter((x) => x.id !== c.id) }))} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
