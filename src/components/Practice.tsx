import { useState } from "react";
import { compareWords, type WordDiff } from "../lib/compare";
import MicButton from "./MicButton";
import SayButton from "./SayButton";

/** Ouve a frase, repete em voz alta e vê quais palavras bateram. */
export default function Practice({ text, rate }: { text: string; rate?: number }) {
  const [spoken, setSpoken] = useState("");
  const [result, setResult] = useState<{ diff: WordDiff[]; score: number } | null>(null);
  const [error, setError] = useState("");

  return (
    <div className="practice">
      <div className="row">
        <span className="phrase">{text}</span>
      </div>
      <div className="row gap">
        <SayButton text={text} rate={rate} />
        <MicButton
          label="Repetir"
          onStart={() => { setError(""); setResult(null); }}
          onInterim={setSpoken}
          onResult={(t) => {
            setSpoken(t);
            if (t) setResult(compareWords(text, t));
          }}
          onError={setError}
        />
      </div>
      {error && <p className="error small">{error}</p>}
      {result && (
        <div className="diff" aria-label="Comparação">
          {result.diff.map((d, i) => (
            <span key={i} className={`w-${d.status}`} title={d.status === "missing" ? "não reconhecida" : d.status === "extra" ? "a mais" : "ok"}>
              {d.word}
            </span>
          ))}
          <span className="muted small"> · {Math.round(result.score * 100)}% das palavras reconhecidas</span>
          {spoken && <div className="muted small">Entendido: “{spoken}”</div>}
        </div>
      )}
    </div>
  );
}
