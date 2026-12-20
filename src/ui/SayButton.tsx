import { useStore } from "../app/store";
import { speak } from "../lib/speech";
import Icon from "./Icon";

export default function SayButton({ text, rate, label = "Ouvir" }: { text: string; rate?: number; label?: string }) {
  const { state } = useStore();
  return (
    <button
      type="button"
      className="btn btn-quiet btn-sm"
      onClick={() => void speak(text, state.settings.voiceURI, rate ?? state.settings.speechRate)}
    >
      <Icon name="play" size={14} />
      {label}
    </button>
  );
}
