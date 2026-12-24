import { useEffect, useId, useRef, useState } from "react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export { obsidianTokens, type ObsidianTokens, type ProductThemeKey } from "./tokens";
export {
  MOTION_DURATION_BASE,
  MOTION_DURATION_FAST,
  MOTION_DURATION_SLOW,
  MOTION_EASE_OUT,
  MOTION_EASE_SNAPPY,
  computePointerTilt,
  staggerDelay,
  usePrefersReducedMotion,
} from "./motion";
import { staggerDelay, usePrefersReducedMotion } from "./motion";

export function ProductShell({ children, product }: { children: ReactNode; product: string }) {
  return <div className={`app app-${product}`}>{children}</div>;
}

export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`shell ${className}`.trim()}>{children}</div>;
}

export function SectionShell({
  children,
  eyebrow,
  title,
  description,
  actions,
  className = "",
  id,
}: {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`ui-section-shell ${className}`.trim()}>
      {eyebrow || title || description || actions ? (
        <header className="ui-section-head">
          <div>
            {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
            {title ? <h2 className="ui-section-title">{title}</h2> : null}
            {description ? <p className="ui-section-desc">{description}</p> : null}
          </div>
          {actions ? <div className="panel-actions">{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function AppHeader({
  monogram,
  name,
  descriptor,
  sessionLabel = "Studio session",
  status = "good",
  actions,
}: {
  monogram: string;
  name: string;
  descriptor: string;
  sessionLabel?: string;
  status?: "good" | "warn" | "bad" | "neutral";
  actions?: ReactNode;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">{monogram}</div>
        <div className="brand-copy"><strong>{name}</strong><span>{descriptor}</span></div>
      </div>
      <div className="top-actions">
        <StatusChip label={sessionLabel} tone={status} />
        {actions}
      </div>
    </header>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions ? <div className="hero-actions">{actions}</div> : null}
    </section>
  );
}

export function Panel({
  children,
  className = "",
  title,
  detail,
  actions,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  detail?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={`panel ${className}`.trim()}>
      {title || detail || actions ? (
        <div className="panel-head">
          <div>
            {title ? <h2>{title}</h2> : null}
            {detail ? <p>{detail}</p> : null}
          </div>
          {actions ? <div className="panel-actions">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatusChip({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  return (
    <span className={`status-chip ${tone}`}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "good" | "warn" | "bad";
  className?: string;
}) {
  return <span className={`ui-badge ui-badge-${tone} ${className}`.trim()}>{children}</span>;
}

export function MetricCard({
  label,
  value,
  detail,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  return (
    <div className={`metric metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </div>
  );
}

export function DataBar({
  label,
  value,
  max = 100,
  displayValue,
}: {
  label: string;
  value: number;
  max?: number;
  displayValue?: string;
}) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (Number.isFinite(value) ? value : 0) / safeMax * 100));
  return (
    <div className="ui-databar">
      <div className="ui-databar-head">
        <span>{label}</span>
        <strong>{displayValue ?? `${Math.round(pct)}%`}</strong>
      </div>
      <div className="metric-track" role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function KeyValueRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="ui-kv-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true">＋</span>
      <strong>{title}</strong>
      <span>{body}</span>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load view",
  body,
  action,
}: {
  title?: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state ui-error-state" role="alert">
      <span className="empty-mark ui-error-mark" aria-hidden="true">!</span>
      <strong>{title}</strong>
      <span>{body}</span>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function LoadingSpinner({ label = "Loading" }: { label?: string }) {
  return (
    <span className="loading-row" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function Skeleton({
  width = "100%",
  height = "12px",
  className = "",
}: {
  width?: string;
  height?: string;
  className?: string;
}) {
  return <span className={`skeleton ${className}`.trim()} style={{ display: "block", width, height }} aria-hidden="true" />;
}

export function Notice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "success" | "warning" | "error";
}) {
  return (
    <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "quiet" | "danger" }) {
  return <button className={`btn ${variant} ${className}`.trim()} {...props}>{children}</button>;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel = "View tabs",
}: {
  items: Array<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="tabs" role="tablist" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className="tab"
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {typeof item.count === "number" ? <span>{item.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <span className="ui-tooltip" aria-describedby={id}>
      {children}
      <span id={id} role="tooltip" className="ui-tooltip-bubble">
        {content}
      </span>
    </span>
  );
}

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  actions,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="ui-dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="ui-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ui-dialog-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description ? <p id={descId}>{description}</p> : null}
          </div>
          <button type="button" className="btn quiet" onClick={onClose} aria-label="Close dialog">
            ✕
          </button>
        </div>
        <div className="ui-dialog-body">{children}</div>
        {actions ? <div className="ui-dialog-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function SectionLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="section-label">
      <span>{children}</span>
      {aside ? <small>{aside}</small> : null}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function Link({
  href,
  children,
  className = "",
  target,
  rel,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const safeRel = target === "_blank" ? rel || "noopener noreferrer" : rel;
  return (
    <a href={href} target={target} rel={safeRel} className={`ui-link ${className}`.trim()} {...props}>
      {children}
    </a>
  );
}

export function Select({
  label,
  hint,
  options,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
}) {
  const selectEl = (
    <span className="ui-select-wrap">
      <select className={`control ui-select ${className}`.trim()} {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      <span className="ui-select-chevron" aria-hidden="true">▾</span>
    </span>
  );

  if (!label) return selectEl;
  return (
    <Field label={label} hint={hint}>
      {selectEl}
    </Field>
  );
}

export function Popover({
  triggerLabel,
  children,
  className = "",
}: {
  triggerLabel: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`ui-popover ${className}`.trim()}>
      <button
        type="button"
        className="btn secondary"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        {triggerLabel}
      </button>
      {open ? (
        <div id={panelId} className="ui-popover-panel" role="region" aria-label={triggerLabel}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function Reveal({
  children,
  index = 0,
  className = "",
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  return (
    <div
      className={`${reduced ? "ui-reveal-reduced" : "ui-reveal"} ${className}`.trim()}
      style={reduced ? undefined : { animationDelay: staggerDelay(index) }}
    >
      {children}
    </div>
  );
}
