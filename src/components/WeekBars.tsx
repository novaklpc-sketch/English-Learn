import type { WeekPoint } from "../lib/progress";

function label(week: string): string {
  const [, m, d] = week.split("-");
  return `${d}/${m}`;
}

/** Barras verticais de uma série, com dica ao passar o mouse e tabela acessível. */
export default function WeekBars({ title, unit, data }: { title: string; unit: string; data: WeekPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <p className="chart-scale">{max > 1 || data.some((d) => d.value > 0) ? `Barra mais alta: ${max} ${unit}. Toque numa barra para ver o valor.` : "Sem registros nas últimas 8 semanas."}</p>
      <div className="bars" role="img" aria-label={`${title}: ${data.map((d) => `semana de ${label(d.week)}, ${d.value} ${unit}`).join("; ")}`}>
        {data.map((d) => (
          <div key={d.week} className="bar-col" tabIndex={0} data-tip={`Semana de ${label(d.week)}: ${d.value} ${unit}`}>
            <div className="bar-track">
              {d.value > 0 && <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />}
            </div>
            <span className="bar-label">{label(d.week)}</span>
          </div>
        ))}
      </div>
      <details className="small">
        <summary>Ver tabela</summary>
        <table>
          <thead><tr><th>Semana de</th><th>{unit}</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.week}><td>{label(d.week)}</td><td>{d.value}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
