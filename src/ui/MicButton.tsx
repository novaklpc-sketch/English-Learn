import { useEffect, useRef, useState } from "react";
import { canRecognize, listen, type Listener } from "../lib/speech";
import Icon from "./Icon";

interface Props {
  continuous?: boolean;
  disabled?: boolean;
  label?: string;
  size?: "lg" | "sm" | "inline";
  onInterim?: (text: string) => void;
  onResult: (text: string, speechTimes: number[]) => void;
  onError?: (msg: string) => void;
  onStart?: () => void;
  onListeningChange?: (on: boolean) => void;
}

/** Botão de microfone: toca para começar a falar, toca de novo para parar. */
export default function MicButton({ continuous, disabled, label = "Falar", size = "inline", onInterim, onResult, onError, onStart, onListeningChange }: Props) {
  const [on, setOn] = useState(false);
  const ref = useRef<Listener | null>(null);

  const unmounted = useRef(false);

  // Para de escutar se a tela fechar com o microfone ligado, sem entregar o que foi ouvido.
  useEffect(
    () => () => {
      unmounted.current = true;
      ref.current?.stop();
    },
    [],
  );

  if (!canRecognize()) {
    return <p className="unsupported">O reconhecimento de fala não funciona neste navegador. Digite a resposta.</p>;
  }

  const set = (v: boolean) => {
    setOn(v);
    onListeningChange?.(v);
  };

  const toggle = () => {
    if (on) {
      ref.current?.stop();
      return;
    }
    set(true);
    onStart?.();
    ref.current = listen({
      continuous,
      onUpdate: (finalText, interim) => !unmounted.current && onInterim?.(`${finalText} ${interim}`.trim()),
      onEnd: (finalText, times) => {
        if (unmounted.current) return;
        set(false);
        onResult(finalText, times);
      },
      onError: (m) => !unmounted.current && onError?.(m),
    });
  };

  if (size === "inline") {
    return (
      <button type="button" className={on ? "btn btn-danger" : "btn btn-secondary"} onClick={toggle} disabled={disabled} aria-pressed={on}>
        <Icon name={on ? "stop" : "mic"} size={20} />
        {on ? "Parar" : label}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={["mic", size === "sm" && "sm", on && "on"].filter(Boolean).join(" ")}
      onClick={toggle}
      disabled={disabled}
      aria-pressed={on}
      aria-label={on ? "Parar" : label}
    >
      <Icon name={on ? "stop" : "mic"} size={size === "sm" ? 22 : 32} />
    </button>
  );
}
