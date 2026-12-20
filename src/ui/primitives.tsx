import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import Icon, { type IconName } from "./Icon";

type Variant = "primary" | "secondary" | "quiet" | "danger";

function btnClass(variant: Variant, size: "md" | "sm", block?: boolean, extra?: string) {
  return ["btn", `btn-${variant}`, size === "sm" && "btn-sm", block && "btn-block", extra].filter(Boolean).join(" ");
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "md" | "sm";
  block?: boolean;
  icon?: IconName;
}

export function Button({ variant = "primary", size = "md", block, icon, className, children, type = "button", ...rest }: BtnProps) {
  return (
    <button type={type} className={btnClass(variant, size, block, className)} {...rest}>
      {icon && <Icon name={icon} size={size === "sm" ? 18 : 20} />}
      {children}
    </button>
  );
}

interface LinkBtnProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: Variant;
  size?: "md" | "sm";
  block?: boolean;
  icon?: IconName;
}

export function LinkButton({ variant = "primary", size = "md", block, icon, className, children, ...rest }: LinkBtnProps) {
  return (
    <a className={btnClass(variant, size, block, className)} {...rest}>
      {icon && <Icon name={icon} size={size === "sm" ? 18 : 20} />}
      {children}
    </a>
  );
}

export function IconButton({ icon, label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button type="button" className="btn btn-quiet btn-icon" aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

export function Card({
  children,
  variant,
  className,
  ...rest
}: { children: ReactNode; variant?: "flat" | "accent"; className?: string } & Record<string, unknown>) {
  return (
    <section className={["card", variant, className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </section>
  );
}

export function CardHead({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="card-head">
      <h2 className="card-title">{title}</h2>
      {aside && <span className="meta">{aside}</span>}
    </div>
  );
}

/** Texto em inglês: sempre na fonte com serifa. */
export function En({ children, size, as: Tag = "p" }: { children: ReactNode; size?: "sm"; as?: "p" | "span" | "div" }) {
  return <Tag className={size ? `en ${size}` : "en"} lang="en">{children}</Tag>;
}

export function LargeTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <header className="large-title">
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </header>
  );
}

export function TopBar({ title, subtitle, back, action }: { title: string; subtitle?: string; back?: string; action?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="topbar-side">
        {back && (
          <a className="btn btn-quiet btn-icon" href={back} aria-label="Voltar">
            <Icon name="back" />
          </a>
        )}
      </div>
      <div className="topbar-title">
        <h1 className="visually-hidden">{title}</h1>
        <strong aria-hidden="true">{title}</strong>
        {subtitle && <span>{subtitle}</span>}
      </div>
      <div className="topbar-side end">{action}</div>
    </header>
  );
}

export function Chip({ children, tone, icon }: { children: ReactNode; tone?: "action"; icon?: IconName }) {
  return (
    <span className={tone ? `chip ${tone}` : "chip"}>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </span>
  );
}

const CALLOUT_ICON: Record<string, IconName> = { hint: "bulb", correct: "check", error: "alert", info: "alert" };

export function Callout({ tone, title, children, role }: { tone: "hint" | "correct" | "error" | "info"; title?: ReactNode; children?: ReactNode; role?: string }) {
  return (
    <div className={`callout ${tone}`} role={role}>
      <Icon name={CALLOUT_ICON[tone]} size={20} />
      <div className="callout-body">
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="field" htmlFor={htmlFor}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span>{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  hrefFor,
  label,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange?: (v: T) => void;
  hrefFor?: (v: T) => string;
  label: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {items.map((it) =>
        hrefFor ? (
          <a key={it.id} role="tab" aria-selected={it.id === value} className="segmented-item" href={hrefFor(it.id)}>
            {it.label}
          </a>
        ) : (
          <button key={it.id} type="button" role="tab" aria-selected={it.id === value} className="segmented-item" onClick={() => onChange?.(it.id)}>
            {it.label}
          </button>
        ),
      )}
    </div>
  );
}

export function ListGroup({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <>
      {label && <p className="group-label">{label}</p>}
      <ul className="list-group">{children}</ul>
    </>
  );
}

export function ListItem({ href, icon, title, description, trailing }: { href?: string; icon?: IconName; title: ReactNode; description?: ReactNode; trailing?: ReactNode }) {
  const inner = (
    <>
      {icon ? (
        <span className="list-item-icon">
          <Icon name={icon} size={20} />
        </span>
      ) : (
        <span />
      )}
      <span>
        <span className="list-item-title">{title}</span>
        {description && <span className="list-item-desc">{description}</span>}
      </span>
      <span className="list-item-trailing">{trailing ?? (href ? <Icon name="chev" size={20} /> : null)}</span>
    </>
  );
  return <li>{href ? <a className="list-item" href={href}>{inner}</a> : <div className="list-item">{inner}</div>}</li>;
}

export function Stat({ value, label, testId }: { value: ReactNode; label: string; testId?: string }) {
  return (
    <div className="stat">
      <span className="stat-value" data-testid={testId}>{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export function Segments({ parts, label }: { parts: { weight: number; state: "done" | "now" | "skipped" | "pending" }[]; label: string }) {
  return (
    <div className="segments" role="img" aria-label={label}>
      {parts.map((p, i) => (
        <span key={i} className={p.state === "pending" ? undefined : p.state} style={{ flex: p.weight }} />
      ))}
    </div>
  );
}

export function Disclosure({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="disclosure">
      <summary>
        <Icon name="chev" size={16} />
        {summary}
      </summary>
      {children}
    </details>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children}
    </div>
  );
}
