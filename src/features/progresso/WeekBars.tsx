import type { WeekPoint } from "../../lib/progress";
import { Disclosure } from "../../ui";

function label(week: string): string {
  const [, m, d] = week.split("-");
  return `${d}/${m}`;
}

/** Barras verticais de uma série, com dica ao tocar e tabela acessível. */
export default function WeekBars({ title, unit, data }: { title: string; unit: string; data: WeekPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const hasData = data.some((d) => d.value > 0);
  return (
    <figure className="chart">
      <figcaption>
        <strong>{title}</strong>
        <span className="meta">{hasData ? `Barra mais alta: ${max} ${unit}. Toque numa barra para ver o valor.` : "Sem registros nas últimas 8 semanas."}</span>
      </figcaption>
      <div className="bars" role="img" aria-label={`${title}: ${data.map((d) => `semana de ${label(d.week)}, ${d.value} ${unit}`).join("; ")}`}>
        {data.map((d) => (
          <div key={d.week} className="bar-col" tabIndex={0} data-tip={`Semana de ${label(d.week)}: ${d.value} ${unit}`}>
            <div className="bar-track">{d.value > 0 && <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />}</div>
            <span className="bar-label">{label(d.week)}</span>
          </div>
        ))}
      </div>
      <Disclosure summary="Ver tabela">
        <table className="data-table">
          <thead>
            <tr>
              <th>Semana de</th>
              <th>{unit}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.week}>
                <td>{label(d.week)}</td>
                <td>{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Disclosure>
    </figure>
  );
}
