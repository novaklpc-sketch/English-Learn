import { lazy, Suspense } from "react";
import { useRoute } from "./router";
import { useStore } from "./store";
import Home from "./pages/Home";
import Revisao from "./pages/Revisao";
import Pronuncia from "./pages/Pronuncia";
import Progresso from "./pages/Progresso";
import Trilha from "./pages/Trilha";
import Config from "./pages/Config";

const Diagnostico = lazy(() => import("./pages/Diagnostico"));
const Conversa = lazy(() => import("./pages/Conversa"));

const NAV = [
  { path: "/", label: "Hoje" },
  { path: "/conversa", label: "Conversa" },
  { path: "/revisao", label: "Revisão" },
  { path: "/pronuncia", label: "Pronúncia" },
  { path: "/progresso", label: "Progresso" },
  { path: "/trilha", label: "Trilha" },
  { path: "/config", label: "Config." },
];

export default function App() {
  const { path } = useRoute();
  const { ready } = useStore();

  let page;
  switch (path) {
    case "/diagnostico": page = <Diagnostico />; break;
    case "/conversa": page = <Conversa />; break;
    case "/revisao": page = <Revisao />; break;
    case "/pronuncia": page = <Pronuncia />; break;
    case "/progresso": page = <Progresso />; break;
    case "/trilha": page = <Trilha />; break;
    case "/config": page = <Config />; break;
    default: page = <Home />;
  }

  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand">English-Learn</a>
        <nav aria-label="Principal">
          {NAV.map((n) => (
            <a key={n.path} href={`#${n.path}`} aria-current={path === n.path ? "page" : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="container">{ready ? <Suspense fallback={<p className="muted">Carregando…</p>}>{page}</Suspense> : <p className="muted">Carregando…</p>}</main>
    </>
  );
}
