import { useEffect, useRef, useState } from "react";
import { useStore } from "../../app/store";
import { today } from "../../lib/dates";
import { MODELS } from "../../lib/models";
import { canRecognize, canSpeak, englishVoices, speak } from "../../lib/speech";
import { clearState, defaultState, exportJson, importJson } from "../../lib/state";
import type { Settings, Theme } from "../../lib/types";
import { Button, Callout, Card, CardHead, Field, Segmented, TopBar } from "../../ui";
import SpotifyCard from "./SpotifyCard";

export default function ConfigPage() {
  const { state, update, replace, resetSession, setChat } = useStore();
  const s = state.settings;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(englishVoices());
  const [msg, setMsg] = useState("");
  const [resetKey, setResetKey] = useState(0);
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
    setMsg("Backup exportado, sem a chave da API.");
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
    if (!window.confirm("Apagar todos os dados do app neste aparelho, inclusive a chave da API? Não dá para desfazer.")) return;
    await clearState();
    replace(defaultState());
    resetSession();
    setChat(null);
    setResetKey((k) => k + 1);
    setMsg("Todos os dados foram apagados.");
  };

  return (
    <div className="screen">
      <TopBar title="Configurações" back="#/mais" />

      <Card>
        <CardHead title="Inteligência artificial" />
        <Field label="Chave da API da Anthropic" hint="Crie em platform.claude.com, em API Keys. Fica salva só neste aparelho e vai apenas para a API da Anthropic. Cada conversa consome créditos da sua conta.">
          <input className="input" type="password" autoComplete="off" value={s.apiKey} onChange={(e) => set("apiKey", e.target.value)} placeholder="sk-ant-..." />
        </Field>
        <Field label="Modelo">
          <select className="input" value={s.model} onChange={(e) => set("model", e.target.value)}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
      </Card>

      <SpotifyCard key={resetKey} clientId={s.spotifyClientId} onClientId={(v) => set("spotifyClientId", v.trim())} />

      <Card>
        <CardHead title="Aparência e rotina" />
        <div className="field">
          <span className="field-label">Tema</span>
          <Segmented<Theme>
            label="Tema"
            items={[
              { id: "auto", label: "Automático" },
              { id: "light", label: "Claro" },
              { id: "dark", label: "Escuro" },
            ]}
            value={s.theme}
            onChange={(v) => set("theme", v)}
          />
        </div>
        <Field label="Tempo diário (minutos)">
          <input className="input" type="number" inputMode="numeric" min={10} max={180} step={5} value={s.dailyMinutes} onChange={(e) => set("dailyMinutes", Math.max(10, Number(e.target.value) || 60))} />
        </Field>
      </Card>

      <Card>
        <CardHead title="Voz" />
        {!canSpeak() && <Callout tone="error">Este navegador não tem síntese de fala.</Callout>}
        {!canRecognize() && <Callout tone="hint">Este navegador não reconhece fala. A conversa funciona digitando.</Callout>}
        <Field label="Voz em inglês">
          <select className="input" value={s.voiceURI} onChange={(e) => set("voiceURI", e.target.value)}>
            <option value="">Padrão do navegador</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </Field>
        <Field label={`Velocidade base: ${s.speechRate.toFixed(2)}x`} hint="A voz fica mais lenta na fase 1 e mais rápida na fase 3.">
          <input type="range" min={0.6} max={1.4} step={0.05} value={s.speechRate} onChange={(e) => set("speechRate", Number(e.target.value))} />
        </Field>
        <Button variant="secondary" icon="play" onClick={() => void speak("Hi! Let's practice your English for work today.", s.voiceURI, s.speechRate)}>
          Testar voz
        </Button>
      </Card>

      <Card>
        <CardHead title="Dados" />
        <p className="meta">Tudo fica neste aparelho. Exporte um backup de vez em quando.</p>
        <div className="btn-row">
          <Button variant="secondary" icon="download" onClick={doExport}>
            Exportar JSON
          </Button>
          <Button variant="secondary" icon="upload" onClick={() => fileRef.current?.click()}>
            Importar JSON
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json" hidden data-testid="import-file" onChange={(e) => e.target.files?.[0] && void doImport(e.target.files[0])} />
        <Button variant="danger" icon="trash" block onClick={() => void doClear()}>
          Apagar tudo
        </Button>
        {msg && (
          <p className="meta" role="status">
            {msg}
          </p>
        )}
      </Card>
    </div>
  );
}
