import { useCurrentTask } from "../../app/hooks";
import { useStore } from "../../app/store";
import { LargeTitle, ListGroup, ListItem } from "../../ui";

export default function MaisPage() {
  const { state } = useStore();
  const { phase } = useCurrentTask();
  const level = state.profile.entryLevel;

  return (
    <div className="screen">
      <LargeTitle title="Mais" subtitle={`${phase.name}.${level ? ` Nível de entrada ${level}.` : ""}`} />
      <ListGroup>
        <ListItem href="#/musica" icon="music" title="Música" description="Listening com as suas músicas e o Spotify" />
        <ListItem href="#/progresso" icon="chart" title="Progresso" description="Minutos, revisões e monólogo semanal" />
        <ListItem href="#/trilha" icon="route" title="Trilha" description="37 tarefas em 3 fases" />
        <ListItem href="#/diagnostico" icon="target" title="Diagnóstico" description="Refaça a cada 3 meses" />
      </ListGroup>
      <ListGroup label="App">
        <ListItem href="#/config" icon="gear" title="Configurações" description="Chave da API, modelo, voz, tema e dados" />
        <ListItem href="#/design" icon="palette" title="Design system" description="Cores, tipografia e componentes" />
      </ListGroup>
    </div>
  );
}
