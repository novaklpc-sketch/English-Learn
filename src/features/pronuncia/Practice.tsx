import { useState } from "react";
import { compareWords, type WordDiff } from "../../lib/compare";
import { En, MicButton, SayButton } from "../../ui";

/** Ouve a frase, repete em voz alta e vê quais palavras bateram. */
export default function Practice({ text, rate }: { text: string; rate?: number }) {
  const [spoken, setSpoken] = useState("");
  const [result, setResult] = useState<{ diff: WordDiff[]; score: number } | null>(null);
  const [error, setError] = useState("");

  return (
    <div className="practice">
      <div className="practice-top">
        <En as="div">
          <span className="phrase">{text}</span>
        </En>
        <div className="practice-actions">
        <SayButton text={text} rate={rate} />
        <MicButton
          label="Repetir"
          onStart={() => {
            setError("");
            setResult(null);
          }}
          onInterim={setSpoken}
          onResult={(t) => {
            setSpoken(t);
            if (t) setResult(compareWords(text, t));
          }}
          onError={setError}
          />
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      {result && (
        <div className="diff" aria-label="Comparação">
          <div className="diff-words" lang="en">
            {result.diff.map((d, i) => (
              <span key={i} className={`w-${d.status}`} title={d.status === "missing" ? "não reconhecida" : d.status === "extra" ? "a mais" : "reconhecida"}>
                {d.word}
              </span>
            ))}
          </div>
          <p className="meta">
            {Math.round(result.score * 100)}% das palavras reconhecidas
            {spoken && (
              <>
                . Entendido: <span lang="en">“{spoken}”</span>
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
