// Core UI primitives — token-based, accessible, spec-driven sizing.
// Variants/sizes follow the UI UX Pro Max component specs.

export function Button({ children, variant = 'primary', size = 'default', className = '', ...props }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap ' +
    'transition-colors focus-ring disabled:pointer-events-none disabled:opacity-50 select-none';
  const sizes = {
    sm: 'h-8 px-3 text-sm',
    default: 'h-10 px-4 text-sm',
    icon: 'h-10 w-10',
  };
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
    secondary: 'bg-muted text-foreground hover:bg-border',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground',
    destructive: 'bg-danger text-white hover:opacity-90',
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({ children, className = '' }) {
  return <div className={`rounded-lg border border-border bg-card shadow-xs ${className}`}>{children}</div>;
}

export function Field({ label, id, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={id} className="block text-sm font-medium text-foreground">{label}</label>}
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

const control =
  'w-full h-10 rounded-md border border-input bg-card px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground focus-ring transition-shadow';

export function Input({ label, id, error, hint, className = '', ...props }) {
  return (
    <Field label={label} id={id} error={error} hint={hint}>
      <input id={id} className={`${control} ${className}`} {...props} />
    </Field>
  );
}

export function Select({ label, id, error, children, className = '', ...props }) {
  return (
    <Field label={label} id={id} error={error}>
      <select id={id} className={`${control} ${className}`} {...props}>{children}</select>
    </Field>
  );
}

export function Badge({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-muted text-muted-foreground',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-danger/10 text-danger',
    accent: 'bg-accent/10 text-accent',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Stat({ label, value, sub, icon, tone = 'rose' }) {
  return (
    <Card className="bog-stat">
      {icon && <span className={'bog-stat-icon bog-stat-' + tone} aria-hidden="true">{icon}</span>}
      <div className="bog-stat-value">{value}</div>
      <div className="bog-stat-label">{label}</div>
      {sub && <div className="bog-stat-sub">{sub}</div>}
    </Card>
  );
}

export function Spinner({ className = '' }) {
  return (
    <svg className={`animate-spin ${className}`} width="16" height="16" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({ title, hint }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-12 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
