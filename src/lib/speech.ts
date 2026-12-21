// Envoltório da Web Speech API (reconhecimento e síntese de fala).

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function canRecognize(): boolean {
  return typeof window !== "undefined" && !!ctor();
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export interface Listener {
  stop(): void;
}

export interface ListenOptions {
  continuous?: boolean;
  onUpdate: (finalText: string, interim: string) => void;
  onEnd: (finalText: string, speechTimes: number[]) => void;
  onError?: (message: string) => void;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "Permissão de microfone negada. Libere o microfone no navegador.",
  "no-speech": "Nenhuma fala detectada. Tente de novo, mais perto do microfone.",
  network: "O reconhecimento de fala precisa de internet.",
  "audio-capture": "Nenhum microfone encontrado.",
};

/**
 * Escuta em inglês. No modo contínuo, reinicia sozinho quando o navegador encerra a escuta
 * por silêncio, até stop() ser chamado.
 */
export function listen(opts: ListenOptions): Listener {
  const Ctor = ctor();
  if (!Ctor) {
    opts.onError?.("Este navegador não reconhece fala. Use o Chrome ou o Edge, ou digite.");
    opts.onEnd("", []);
    return { stop() {} };
  }
  let finalText = "";
  const times: number[] = [];
  let stopped = false;
  let rec: Recognition;

  const start = () => {
    rec = new Ctor();
    rec.lang = "en-US";
    rec.continuous = !!opts.continuous;
    rec.interimResults = true;
    rec.onresult = (e) => {
      times.push(performance.now());
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText = `${finalText} ${r[0].transcript}`.trim();
        else interim += r[0].transcript;
      }
      opts.onUpdate(finalText, interim);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" && opts.continuous) return;
      if (e.error === "aborted") return;
      opts.onError?.(ERRORS[e.error] ?? `Erro no reconhecimento de fala: ${e.error}`);
      stopped = true;
    };
    rec.onend = () => {
      if (opts.continuous && !stopped) {
        start();
        return;
      }
      opts.onEnd(finalText, times);
    };
    try {
      rec.start();
    } catch {
      // alguns navegadores (Safari no iPhone) recusam reiniciar a escuta sem um toque
      stopped = true;
      opts.onEnd(finalText, times);
    }
  };

  start();
  return {
    stop() {
      stopped = true;
      try {
        rec.stop();
      } catch {
        // a escuta já tinha terminado
      }
    },
  };
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
}

let primed = false;

/**
 * No iPhone, o Safari só deixa o app falar depois de uma primeira fala iniciada por um toque.
 * Chamar dentro do toque do usuário (por exemplo, em "Começar conversa") libera as falas seguintes,
 * que chegam depois da resposta da IA.
 */
export function primeSpeech(): void {
  if (primed || !canSpeak()) return;
  primed = true;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

export function speak(text: string, voiceURI: string, rate: number): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak() || !text.trim()) return resolve();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate;
    const voice = englishVoices().find((v) => v.voiceURI === voiceURI);
    if (voice) u.voice = voice;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}

/** Velocidade da voz sugerida por fase: mais lenta no começo. */
export function rateForPhase(base: number, phase: number): number {
  const factor = phase === 1 ? 0.85 : phase === 2 ? 0.95 : 1.05;
  return Math.round(base * factor * 100) / 100;
}
