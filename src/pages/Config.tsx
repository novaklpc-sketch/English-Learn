import { useEffect, useRef, useState } from "react";
import { MODELS } from "../lib/models";
import { canRecognize, canSpeak, englishVoices, speak } from "../lib/speech";
import { clearState, defaultState, exportJson, importJson } from "../lib/state";
import { today } from "../lib/dates";
import type { Settings } from "../lib/types";
import { useStore } from "../store";

export default function Config() {
  const { state, update, replace } = useStore();
  const s = state.settings;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(englishVoices());
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!canSpeak()) return;
    const on = () => setVoices(englishVoices());
    window.speechSynthesis.addEventListener("voiceschanged", on);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", on);
  }, []);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => update((st) => ({ ...st, settings: { ...st.settings, [k]: v } }));

  const doExport = () => {
    const blob = new Blob([exportJson(state)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `english-learn-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Backup exportado (sem a chave da API).");
  };

  const doImport = async (file: File) => {
    try {
      replace(importJson(await file.text(), state));
      setMsg("Backup importado.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  const doClear = async () => {
    if (!window.confirm("Apagar todos os dados do app neste navegador, inclusive a chave da API? Não dá para desfazer.")) return;
    await clearState();
    replace(defaultState());
    setMsg("Todos os dados foram apagados.");
  };

  return (
    <>
      <section className="card">
        <h2>Configurações</h2>
        <label className="field">
          Chave da API da Anthropic
          <input type="password" autoComplete="off" value={s.apiKey} onChange={(e) => set("apiKey", e.target.value)} placeholder="sk-ant-..." />
        </label>
        <p className="small muted">
          Crie a chave no Claude Console (platform.claude.com), em API Keys. Ela fica salva só neste navegador e é enviada apenas para a API da Anthropic. Cada conversa consome créditos da sua conta.
        </p>
        <label className="field">
          Modelo
          <select value={s.model} onChange={(e) => set("model", e.target.value)}>
            {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label className="field">
          Tempo diário (minutos)
          <input type="number" min={10} max={180} step={5} value={s.dailyMinutes} onChange={(e) => set("dailyMinutes", Math.max(10, Number(e.target.value) || 60))} />
        </label>
      </section>

      <section className="card">
        <h3>Voz</h3>
        {!canSpeak() && <p className="error small">Este navegador não tem síntese de fala.</p>}
        {!canRecognize() && <p className="error small">Este navegador não reconhece fala. Use o Chrome ou o Edge para falar com a IA.</p>}
        <label className="field">
          Voz em inglês
          <select value={s.voiceURI} onChange={(e) => set("voiceURI", e.target.value)}>
            <option value="">Padrão do navegador</option>
            {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
          </select>
        </label>
        <label className="field">
          Velocidade base: {s.speechRate.toFixed(2)}x
          <input type="range" min={0.6} max={1.4} step={0.05} value={s.speechRate} onChange={(e) => set("speechRate", Number(e.target.value))} />
        </label>
        <p className="small muted">A voz fica mais lenta na fase 1 e mais rápida na fase 3.</p>
        <button type="button" className="ghost" onClick={() => void speak("Hi! Let's practice your English for work today.", s.voiceURI, s.speechRate)}>Testar voz</button>
      </section>

      <section className="card">
        <h3>Dados</h3>
        <p className="small muted">Tudo fica neste navegador. Exporte um backup de vez em quando.</p>
        <div className="row gap wrap">
          <button type="button" onClick={doExport}>Exportar JSON</button>
          <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>Importar JSON</button>
          <input ref={fileRef} type="file" accept="application/json" hidden data-testid="import-file" onChange={(e) => e.target.files?.[0] && void doImport(e.target.files[0])} />
          <button type="button" className="danger" onClick={() => void doClear()}>Apagar tudo</button>
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>
    </>
  );
}
