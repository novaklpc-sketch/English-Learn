import { useState } from "react";
import Practice from "../components/Practice";
import SayButton from "../components/SayButton";
import { SOUNDS } from "../data/sounds";
import { useCurrentTask } from "../hooks";
import { daysBetween, today } from "../lib/dates";

/** Som da semana: gira pelos 7 sons, uma semana para cada, a partir de uma data fixa. */
export function soundOfWeek(now = today()): number {
  const weeks = Math.floor(daysBetween("2026-01-05", now) / 7);
  return ((weeks % SOUNDS.length) + SOUNDS.length) % SOUNDS.length;
}

export default function Pronuncia() {
  const { task, rate } = useCurrentTask();
  const weekly = soundOfWeek();
  const [selected, setSelected] = useState(weekly);
  const sound = SOUNDS[selected];

  return (
    <>
      <section className="card">
        <h2>Pronúncia</h2>
        <label className="field">
          Som
          <select value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
            {SOUNDS.map((s, i) => (
              <option key={s.id} value={i}>{i + 1}. {s.title}{i === weekly ? " (som da semana)" : ""}</option>
            ))}
          </select>
        </label>
        <h3>{sound.title}</h3>
        <p>{sound.problem}</p>
        <p className="small"><strong>Como fazer:</strong> {sound.tip}</p>
        <h4>Pares mínimos (certo × erro típico)</h4>
        <ul className="plain">
          {sound.pairs.map(([right, wrong]) => (
            <li key={right} className="row gap wrap">
              <strong>{right}</strong> <span className="muted">× {wrong}</span>
              <SayButton text={right.replace(/\s*\(.*\)/, "")} rate={0.8} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>Palavras</h3>
        {sound.words.map((w) => <Practice key={w} text={w} rate={0.85} />)}
      </section>

      <section className="card">
        <h3>Frases</h3>
        {sound.sentences.map((s) => <Practice key={s} text={s} rate={rate} />)}
      </section>

      <section className="card">
        <h3>Shadowing: expressões da tarefa “{task.title}”</h3>
        <p className="small muted">Ouça, repita junto imitando ritmo e entonação, e depois repita sozinho para conferir.</p>
        {task.expressions.map((e) => <Practice key={e} text={e} rate={rate} />)}
      </section>
    </>
  );
}
