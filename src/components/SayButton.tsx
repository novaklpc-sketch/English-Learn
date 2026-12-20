import { speak } from "../lib/speech";
import { useStore } from "../store";

export default function SayButton({ text, rate, label = "▶ Ouvir" }: { text: string; rate?: number; label?: string }) {
  const { state } = useStore();
  return (
    <button type="button" className="ghost small" onClick={() => void speak(text, state.settings.voiceURI, rate ?? state.settings.speechRate)}>
      {label}
    </button>
  );
}
