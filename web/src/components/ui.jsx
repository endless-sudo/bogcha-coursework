// Small, accessible UI primitives styled with Tailwind (shadcn-style patterns
// from the UI Pro Max skill: role-based tokens, visible focus rings, clear
// disabled/hover states).

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const base =
    'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ' +
    'disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-brand text-brand-fg hover:bg-indigo-700',
    ghost: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>
  );
}

export function Input({ label, id, error, ...props }) {
  return (
    <label htmlFor={id} className="block space-y-1">
      {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
      <input
        id={id}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm
                   focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
        {...props}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Stat({ label, value }) {
  return (
    <Card className="p-5">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-bold text-slate-900">{value}</div>
    </Card>
  );
}
