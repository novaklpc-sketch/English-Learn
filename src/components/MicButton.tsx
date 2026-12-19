import { useRef, useState } from "react";
import { canRecognize, listen, type Listener } from "../lib/speech";

interface Props {
  continuous?: boolean;
  disabled?: boolean;
  label?: string;
  onInterim?: (text: string) => void;
  onResult: (text: string, speechTimes: number[]) => void;
  onError?: (msg: string) => void;
  onStart?: () => void;
}

/** Botão de microfone: toca para começar a falar, toca de novo para parar. */
export default function MicButton({ continuous, disabled, label = "Falar", onInterim, onResult, onError, onStart }: Props) {
  const [on, setOn] = useState(false);
  const ref = useRef<Listener | null>(null);

  if (!canRecognize()) {
    return <span className="muted small">Reconhecimento de fala indisponível neste navegador (use Chrome ou Edge). Digite a resposta.</span>;
  }

  const toggle = () => {
    if (on) {
      ref.current?.stop();
      return;
    }
    setOn(true);
    onStart?.();
    ref.current = listen({
      continuous,
      onUpdate: (finalText, interim) => onInterim?.(`${finalText} ${interim}`.trim()),
      onEnd: (finalText, times) => {
        setOn(false);
        onResult(finalText, times);
      },
      onError: (m) => onError?.(m),
    });
  };

  return (
    <button type="button" className={on ? "mic on" : "mic"} onClick={toggle} disabled={disabled} aria-pressed={on}>
      {on ? "⏹ Parar" : `🎤 ${label}`}
    </button>
  );
}
