import { useEffect, useState } from "react";
import { Button, Callout, Card, CardHead, Chip, Disclosure, En, Field, Icon, ListGroup, ListItem, Segmented, Segments, Stat, TopBar, type IconName } from "../../ui";

const COLORS: { token: string; name: string; role: string }[] = [
  { token: "bg", name: "Fundo", role: "Fundo da tela" },
  { token: "surface", name: "Superfície", role: "Cards e listas" },
  { token: "surface-2", name: "Superfície 2", role: "Selos, trilhos, estatísticas" },
  { token: "line", name: "Linha", role: "Bordas e divisórias" },
  { token: "text", name: "Texto", role: "Texto principal" },
  { token: "text-2", name: "Texto de apoio", role: "Legendas e descrições" },
  { token: "brand", name: "Marca", role: "Identidade" },
  { token: "action", name: "Ação", role: "Botões, links, aba ativa" },
  { token: "correct", name: "Certo", role: "Acerto e etapa concluída" },
  { token: "hint", name: "Dica", role: "Dicas de autocorreção" },
  { token: "danger", name: "Erro", role: "Erros e ações destrutivas" },
  { token: "chart", name: "Gráfico", role: "Barras dos gráficos" },
];

const ICONS: IconName[] = ["home", "chat", "cards", "wave", "more", "mic", "play", "pause", "music", "link", "bulb", "check", "x", "alert", "chart", "route", "target", "gear", "palette", "keyboard", "send", "flame", "plus", "trash", "download", "upload"];

function useTokenValues(): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const read = () => {
      const cs = getComputedStyle(document.documentElement);
      setValues(Object.fromEntries(COLORS.map((c) => [c.token, cs.getPropertyValue(`--${c.token}`).trim()])));
    };
    read();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      mq.removeEventListener("change", read);
      obs.disconnect();
    };
  }, []);
  return values;
}

export default function DesignPage() {
  const values = useTokenValues();
  const [seg, setSeg] = useState("a");

  return (
    <div className="screen">
      <TopBar title="Design system" back="#/mais" />
      <p className="meta">Tokens e componentes do app, ao vivo no tema atual. Troque o tema em Configurações para ver o outro modo.</p>

      <Card>
        <CardHead title="Princípios" />
        <ul className="criteria">
          <li>Inglês praticado sempre na fonte com serifa; interface em português na sans.</li>
          <li>Cada cor tem um papel fixo: azul é ação, verde é certo, âmbar é dica, vermelho é erro.</li>
          <li>Alvo de toque mínimo de 44 px. Texto com contraste AA nos dois modos.</li>
          <li>O microfone é o elemento de destaque; o resto fica discreto.</li>
        </ul>
      </Card>

      <Card>
        <CardHead title="Cores" />
        <ul className="swatches">
          {COLORS.map((c) => (
            <li key={c.token} className="swatch">
              <span className="swatch-color" style={{ background: `var(--${c.token})` }} />
              <span>
                <strong>{c.name}</strong>
                <span className="meta">
                  --{c.token} {values[c.token]}
                </span>
                <span className="meta">{c.role}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHead title="Tipografia" aside="Atkinson Hyperlegible Next e Newsreader" />
        <div className="type-row"><span className="meta">Título 32</span><span className="type-sample t-2xl">Sessão de hoje</span></div>
        <div className="type-row"><span className="meta">Seção 19</span><span className="type-sample t-lg">Tarefa da semana</span></div>
        <div className="type-row"><span className="meta">Corpo 16</span><span className="type-sample">Responda falando ou digitando.</span></div>
        <div className="type-row"><span className="meta">Apoio 14</span><span className="type-sample meta">3 cartões para revisar hoje</span></div>
        <div className="type-row"><span className="meta">Inglês 19</span><En as="span">I've just joined the design team.</En></div>
      </Card>

      <Card>
        <CardHead title="Espaçamento e raios" />
        <div className="scale">
          {[4, 8, 12, 16, 24, 32, 48].map((n) => (
            <div key={n}>
              <i style={{ width: n, height: n }} />
              {n}
            </div>
          ))}
        </div>
        <div className="scale">
          {[
            ["8", "var(--radius-sm)"],
            ["14", "var(--radius-md)"],
            ["22", "var(--radius-lg)"],
            ["pílula", "var(--radius-pill)"],
          ].map(([l, r]) => (
            <div key={l}>
              <i style={{ width: 56, height: 36, borderRadius: r }} />
              {l}
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title="Botões" />
        <div className="btn-row">
          <Button>Principal</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="quiet">Discreto</Button>
          <Button variant="danger">Apagar</Button>
        </div>
        <div className="btn-row">
          <Button size="sm" icon="play">Pequeno</Button>
          <Button size="sm" variant="secondary" disabled>
            Desativado
          </Button>
        </div>
        <div className="record-row">
          <button type="button" className="mic" aria-label="Microfone (exemplo)">
            <Icon name="mic" size={32} />
          </button>
          <button type="button" className="mic on" aria-label="Microfone gravando (exemplo)">
            <Icon name="stop" size={32} />
          </button>
        </div>
      </Card>

      <Card>
        <CardHead title="Avisos" />
        <Callout tone="hint">
          <En size="sm">How do we say age in English? Try again with the verb “to be”.</En>
        </Callout>
        <Callout tone="correct" title="Exatamente isso!">
          <En size="sm">I'm 30 years old.</En>
        </Callout>
        <Callout tone="error" title="Não deu certo">A chave da API é inválida. Confira em Configurações.</Callout>
        <Callout tone="info" title="Comece pelo diagnóstico">Ele escolhe a fase certa para você.</Callout>
      </Card>

      <Card>
        <CardHead title="Campos e seleção" />
        <Field label="Campo de texto" hint="Texto de ajuda abaixo do campo.">
          <input className="input" placeholder="Digite aqui" />
        </Field>
        <Field label="Campo em inglês">
          <input className="input en" defaultValue="I'm 30 years old." />
        </Field>
        <Segmented label="Exemplo" items={[{ id: "a", label: "Revisar" }, { id: "b", label: "Caderno" }]} value={seg} onChange={setSeg} />
        <div className="row-wrap">
          <Chip>Selo</Chip>
          <Chip tone="action">Semana atual</Chip>
          <Chip icon="flame">4 dias seguidos</Chip>
        </div>
      </Card>

      <Card>
        <CardHead title="Dados e progresso" />
        <div className="stats">
          <Stat value={85} label="palavras por minuto" />
          <Stat value={6} label="pausas longas" />
          <Stat value="182s" label="duração" />
        </div>
        <Segments
          label="Exemplo de progresso"
          parts={[
            { weight: 15, state: "done" },
            { weight: 20, state: "now" },
            { weight: 10, state: "skipped" },
            { weight: 10, state: "pending" },
            { weight: 5, state: "pending" },
          ]}
        />
        <Disclosure summary="Detalhe recolhível">
          <p>Conteúdo que aparece ao abrir.</p>
        </Disclosure>
      </Card>

      <ListGroup label="Lista agrupada">
        <ListItem href="#/design" icon="chart" title="Item com ícone" description="Descrição em uma linha" />
        <ListItem icon="gear" title="Item sem link" trailing={<Chip>Selo</Chip>} />
      </ListGroup>

      <Card>
        <CardHead title="Ícones" aside={`${ICONS.length} ícones`} />
        <ul className="icon-grid">
          {ICONS.map((n) => (
            <li key={n}>
              <Icon name={n} />
              <span className="meta">{n}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
