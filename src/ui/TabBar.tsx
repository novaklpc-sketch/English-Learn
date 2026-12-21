import Icon, { type IconName } from "./Icon";

const TABS: { path: string; label: string; icon: IconName }[] = [
  { path: "/", label: "Hoje", icon: "home" },
  { path: "/conversa", label: "Conversa", icon: "chat" },
  { path: "/revisao", label: "Revisão", icon: "cards" },
  { path: "/pronuncia", label: "Pronúncia", icon: "wave" },
  { path: "/mais", label: "Mais", icon: "more" },
];

/** Telas que ficam dentro da aba Mais. */
const MAIS = ["/mais", "/progresso", "/trilha", "/diagnostico", "/config", "/design", "/musica", "/musica/tocar"];

export function activeTab(path: string): string {
  return MAIS.includes(path) ? "/mais" : TABS.some((t) => t.path === path) ? path : "/";
}

export default function TabBar({ path }: { path: string }) {
  const active = activeTab(path);
  return (
    <nav className="tabbar" aria-label="Principal">
      <div className="tabbar-inner">
        {TABS.map((t) => (
          <a key={t.path} className="tab" href={`#${t.path}`} aria-current={active === t.path ? "page" : undefined}>
            <Icon name={t.icon} size={26} />
            <span>{t.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
