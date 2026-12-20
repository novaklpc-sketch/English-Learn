import { useState } from "react";
import { useCurrentTask } from "../../app/hooks";
import { SOUNDS } from "../../data/sounds";
import { daysBetween, today } from "../../lib/dates";
import { Card, CardHead, En, Field, LargeTitle, SayButton } from "../../ui";
import Practice from "./Practice";

/** Som da semana: gira pelos 7 sons, uma semana para cada, a partir de uma data fixa. */
export function soundOfWeek(now = today()): number {
  const weeks = Math.floor(daysBetween("2026-01-05", now) / 7);
  return ((weeks % SOUNDS.length) + SOUNDS.length) % SOUNDS.length;
}

export default function PronunciaPage() {
  const { task, rate } = useCurrentTask();
  const weekly = soundOfWeek();
  const [selected, setSelected] = useState(weekly);
  const sound = SOUNDS[selected];

  return (
    <div className="screen">
      <LargeTitle title="Pronúncia" subtitle="Ouça, repita e veja quais palavras o app reconheceu." />
      <Card>
        <Field label="Som">
          <select className="input" value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
            {SOUNDS.map((s, i) => (
              <option key={s.id} value={i}>
                {i + 1}. {s.title}
                {i === weekly ? " (som da semana)" : ""}
              </option>
            ))}
          </select>
        </Field>
        <h2 className="card-title">{sound.title}</h2>
        <p>{sound.problem}</p>
        <p className="meta">
          <strong>Como fazer:</strong> {sound.tip}
        </p>
      </Card>

      <Card>
        <CardHead title="Pares mínimos" aside="certo × erro típico" />
        <ul className="plain-list pairs">
          {sound.pairs.map(([right, wrong]) => (
            <li key={right} className="pair">
              <En as="span">
                <strong>{right}</strong> <span className="pair-wrong">× {wrong}</span>
              </En>
              <SayButton text={right.replace(/\s*\(.*\)/, "")} rate={0.8} />
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHead title="Palavras" />
        <div className="practice-list">
          {sound.words.map((w) => (
            <Practice key={w} text={w} rate={0.85} />
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title="Frases" />
        <div className="practice-list">
          {sound.sentences.map((s) => (
            <Practice key={s} text={s} rate={rate} />
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title="Shadowing" aside={task.title} />
        <p className="meta">Ouça, repita junto imitando ritmo e entonação, e depois repita sozinho para conferir.</p>
        <div className="practice-list">
          {task.expressions.map((e) => (
            <Practice key={e} text={e} rate={rate} />
          ))}
        </div>
      </Card>
    </div>
  );
}
