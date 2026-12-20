import { lazy, Suspense, useEffect } from "react";
import { TabBar } from "../ui";
import { useRoute } from "./router";
import { useStore } from "./store";
import HojePage from "../features/hoje/HojePage";
import RevisaoPage from "../features/revisao/RevisaoPage";
import PronunciaPage from "../features/pronuncia/PronunciaPage";
import ProgressoPage from "../features/progresso/ProgressoPage";
import TrilhaPage from "../features/trilha/TrilhaPage";
import ConfigPage from "../features/config/ConfigPage";
import MaisPage from "../features/mais/MaisPage";
import DesignPage from "../features/design/DesignPage";

// As telas que usam a IA carregam o SDK da Anthropic só quando abertas.
const ConversaPage = lazy(() => import("../features/conversa/ConversaPage"));
const DiagnosticoPage = lazy(() => import("../features/diagnostico/DiagnosticoPage"));

const THEME_COLOR = { light: "#f3f6fa", dark: "#0d1624" };

export default function App() {
  const { path } = useRoute();
  const { ready, state } = useStore();
  const theme = state.settings.theme;

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    try {
      localStorage.setItem("english-learn-theme", theme);
    } catch {
      // armazenamento indisponível: o tema vale só nesta sessão
    }
    if (theme === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    const dark = theme === "dark" || (theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light);
  }, [theme, ready]);

  let page;
  switch (path) {
    case "/conversa": page = <ConversaPage />; break;
    case "/revisao": page = <RevisaoPage />; break;
    case "/pronuncia": page = <PronunciaPage />; break;
    case "/mais": page = <MaisPage />; break;
    case "/progresso": page = <ProgressoPage />; break;
    case "/trilha": page = <TrilhaPage />; break;
    case "/diagnostico": page = <DiagnosticoPage />; break;
    case "/config": page = <ConfigPage />; break;
    case "/design": page = <DesignPage />; break;
    default: page = <HojePage />;
  }

  const loading = <p className="screen meta" role="status">Carregando…</p>;

  return (
    <div className="app-shell">
      <main>{ready ? <Suspense fallback={loading}>{page}</Suspense> : loading}</main>
      <TabBar path={path} />
    </div>
  );
}
