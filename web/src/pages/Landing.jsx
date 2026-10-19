import { Button, Card } from '../components/ui.jsx';

const FEATURES = [
  { icon: '👶', title: 'Child records', text: 'Enrolment, groups and protected identity data, encrypted and masked.' },
  { icon: '🕐', title: 'Attendance', text: 'Daily check-in / check-out and absence tracking per group.' },
  { icon: '💳', title: 'Invoices & payments', text: 'Monthly invoices with balances and manual payment records.' },
  { icon: '🛡️', title: 'Role-based access', text: 'Admins, teachers and parents each see only what they should.' },
];

export default function Landing({ onSignIn }) {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-sm font-bold text-brand-fg">B</div>
          <span className="text-lg font-bold">Bogcha</span>
        </div>
        <Button onClick={onSignIn}>Sign in</Button>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-brand-soft to-white">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand shadow-sm ring-1 ring-brand/20">
            Kindergarten management, simplified
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Run your kindergarten with <span className="text-brand">peace of mind</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Bogcha brings children, attendance, staff and finances into one secure portal —
            for administrators, teachers and parents.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button onClick={onSignIn} className="px-6 py-3">Get started</Button>
            <a href="#features"><Button variant="ghost" className="px-6 py-3">Learn more</Button></a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-slate-900">Everything in one place</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
          A single secure system for the whole kindergarten.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Card key={f.title} className="p-6 transition hover:shadow-md">
              <div className="text-3xl">{f.icon}</div>
              <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{f.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-brand-fg">
          <h2 className="text-3xl font-bold">Ready to get organised?</h2>
          <p className="mx-auto mt-3 max-w-lg text-indigo-100">
            Sign in to your kindergarten portal and manage your day with confidence.
          </p>
          <div className="mt-8 flex justify-center">
            <Button onClick={onSignIn} variant="ghost" className="px-6 py-3">Sign in</Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-slate-400">
          © {new Date().getFullYear()} Bogcha · Demonstration project · UDE5007CM
        </div>
      </footer>
    </div>
  );
}
