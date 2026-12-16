import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { HeroScene, Blob, Star, Cloud, Heart } from '../components/illustrations.jsx';
import { IconChildren, IconCheck, IconFinance, IconOverview } from '../components/icons.jsx';
import { useLang, LangSwitcher } from '../i18n.jsx';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] } }),
};
function Reveal({ children, i = 0, className = '' }) {
  return (
    <motion.div className={className} custom={i} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
      {children}
    </motion.div>
  );
}
function Counter({ to, suffix = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf; const start = performance.now(); const dur = 1200;
    const tick = (t) => { const p = Math.min((t - start) / dur, 1); setN(Math.floor(p * to)); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}
const Pill = ({ children, onClick, variant = 'primary' }) => {
  const styles = variant === 'primary'
    ? 'bg-grape text-white shadow-lg shadow-grape/30 hover:bg-grape-deep'
    : 'bg-white text-grape-deep border border-grape/20 hover:bg-grape/5';
  return (
    <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={onClick}
      className={`rounded-full px-6 py-3 text-base font-bold transition-colors ${styles}`}>{children}</motion.button>
  );
};

const PHOTOS = ['classroom', 'playtime', 'reading', 'craft', 'outdoor', 'activity', 'blocks', 'teacher'];

export default function Landing({ onSignIn }) {
  const { t } = useLang();
  const STATS = [
    { to: 50, suffix: '+', label: t('stats.kindergartens') },
    { to: 4200, suffix: '+', label: t('stats.children') },
    { to: 98, suffix: '%', label: t('stats.parents') },
    { to: 12, suffix: 'k', label: t('stats.checkins') },
  ];
  const FEATURES = [
    { icon: <IconChildren />, t: t('feat.children.t'), d: t('feat.children.d'), bg: 'bg-sky/15', fg: 'text-sky' },
    { icon: <IconCheck />, t: t('feat.attendance.t'), d: t('feat.attendance.d'), bg: 'bg-mint/15', fg: 'text-mint' },
    { icon: <IconFinance />, t: t('feat.finance.t'), d: t('feat.finance.d'), bg: 'bg-coral/15', fg: 'text-coral' },
    { icon: <IconOverview />, t: t('feat.sync.t'), d: t('feat.sync.d'), bg: 'bg-grape/15', fg: 'text-grape' },
  ];
  const STEPS = [
    { emoji: '🌅', t: t('step1.t'), d: t('step1.d'), color: 'bg-sunny/20' },
    { emoji: '🎨', t: t('step2.t'), d: t('step2.d'), color: 'bg-coral/20' },
    { emoji: '👋', t: t('step3.t'), d: t('step3.d'), color: 'bg-mint/20' },
  ];
  const ROLES = [
    { t: t('role.admins.t'), d: t('role.admins.d'), color: 'from-grape to-bubble' },
    { t: t('role.teachers.t'), d: t('role.teachers.d'), color: 'from-sky to-mint' },
    { t: t('role.parents.t'), d: t('role.parents.d'), color: 'from-coral to-sunny' },
  ];

  return (
    <div className="overflow-hidden bg-cream text-slate-800">
      <nav className="sticky top-0 z-40 border-b border-black/5 bg-cream/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-grape text-lg font-bold text-white shadow-md shadow-grape/30">B</div>
            <span className="font-display text-xl font-semibold text-grape-deep">Bogcha</span>
          </div>
          <div className="flex items-center gap-3">
            <LangSwitcher />
            <Pill variant="outline" onClick={onSignIn}>{t('nav.signin')}</Pill>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-blob absolute -left-20 top-10 h-72 w-72 bg-grape/20 blur-2xl" />
          <div className="animate-blob absolute right-0 top-40 h-80 w-80 bg-sky/20 blur-2xl" style={{ animationDelay: '2s' }} />
          <div className="animate-blob absolute bottom-0 left-1/3 h-72 w-72 bg-coral/20 blur-2xl" style={{ animationDelay: '4s' }} />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}
              className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-grape-deep shadow-sm">
              <Heart className="h-4 w-4" /> {t('hero.badge')}
            </motion.div>
            <motion.h1 variants={fadeUp} initial="hidden" animate="show" custom={1}
              className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {t('hero.a')}<span className="text-coral">{t('hero.b')}</span>{t('hero.c')}
            </motion.h1>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={2} className="mt-5 max-w-md text-lg font-medium text-slate-600">
              {t('hero.subtitle')}
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-8 flex flex-wrap items-center gap-3">
              <Pill onClick={onSignIn}>{t('hero.cta')}</Pill>
              <a href="#features"><Pill variant="outline">{t('hero.tour')}</Pill></a>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={4} className="mt-7 flex items-center gap-3">
              <div className="flex -space-x-2">
                {['bg-coral', 'bg-sky', 'bg-mint', 'bg-sunny'].map((c) => <div key={c} className={`h-8 w-8 rounded-full border-2 border-cream ${c}`} />)}
              </div>
              <p className="text-sm font-semibold text-slate-500">{t('hero.loved')}</p>
            </motion.div>
          </div>
          <div className="relative">
            <motion.div initial={{ opacity: 0, scale: 0.9, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              <HeroScene className="w-full drop-shadow-xl" />
            </motion.div>
            {/* Real photo card overlapping the scene */}
            <motion.img src="/img/playtime.jpg" alt="Children playing" loading="lazy"
              initial={{ opacity: 0, y: 20, rotate: 6 }} animate={{ opacity: 1, y: 0, rotate: 6 }} transition={{ delay: 0.4, duration: 0.6 }}
              className="animate-float absolute -bottom-6 -left-4 h-28 w-40 rounded-2xl border-4 border-white object-cover shadow-xl sm:h-32 sm:w-48" />
            <Star className="animate-float absolute -left-2 top-6 h-10 w-10 drop-shadow" />
            <Star className="animate-floatSlow absolute right-6 top-0 h-7 w-7" color="#fb7185" />
            <Cloud className="animate-float absolute -right-3 bottom-16 h-12 w-16 drop-shadow" />
          </div>
        </div>
      </header>

      {/* Stats */}
      <section className="mx-auto max-w-6xl px-5 pb-6">
        <div className="grid grid-cols-2 gap-4 rounded-3xl bg-white p-6 shadow-lg shadow-black/5 sm:grid-cols-4 sm:p-8">
          {STATS.map((s, i) => (
            <Reveal key={i} i={i} className="text-center">
              <div className="font-display text-3xl font-bold text-grape sm:text-4xl"><Counter to={s.to} suffix={s.suffix} /></div>
              <div className="mt-1 text-sm font-semibold text-slate-500">{s.label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <Reveal className="text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('features.title')}</h2>
          <p className="mx-auto mt-3 max-w-md text-slate-500">{t('features.subtitle')}</p>
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Reveal key={i} i={i}>
              <motion.div whileHover={{ y: -6, rotate: -1 }} transition={{ type: 'spring', stiffness: 300 }}
                className="h-full rounded-3xl border border-black/5 bg-white p-6 shadow-sm">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${f.bg} ${f.fg}`}>{f.icon}</div>
                <h3 className="mt-4 font-display text-lg font-semibold">{f.t}</h3>
                <p className="mt-1.5 text-sm text-slate-500">{f.d}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Photo gallery */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('gallery.title')}</h2>
            <p className="mx-auto mt-3 max-w-md text-slate-500">{t('gallery.subtitle')}</p>
          </Reveal>
          <div className="columns-2 gap-4 md:columns-4 [&>*]:mb-4">
            {PHOTOS.map((p, i) => (
              <Reveal key={p} i={i % 4}>
                <motion.div whileHover={{ scale: 1.03, rotate: i % 2 ? 1.5 : -1.5 }} transition={{ type: 'spring', stiffness: 300 }}
                  className="overflow-hidden rounded-3xl border-4 border-white shadow-md">
                  <img src={`/img/${p}.jpg`} alt="Kindergarten life" loading="lazy" className="w-full object-cover" />
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* A day with Bogcha */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Reveal className="text-center"><h2 className="font-display text-3xl font-bold sm:text-4xl">{t('day.title')} ☀️</h2></Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={i} i={i}>
              <div className={`rounded-3xl ${s.color} p-7 text-center`}>
                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-sm">{s.emoji}</div>
                <h3 className="font-display text-xl font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm font-medium text-slate-500">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {ROLES.map((r, i) => (
            <Reveal key={i} i={i}>
              <div className={`h-full rounded-3xl bg-gradient-to-br ${r.color} p-7 text-white shadow-lg`}>
                <h3 className="font-display text-2xl font-bold">{r.t}</h3>
                <p className="mt-3 font-medium text-white/90">{r.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-grape via-bubble to-coral px-6 py-16 text-center text-white shadow-2xl">
          <Blob className="absolute -right-10 -top-10 h-48 w-48 opacity-20" color="#ffffff" />
          <Blob className="animate-blob absolute -bottom-12 -left-10 h-56 w-56 opacity-20" color="#ffffff" />
          <Star className="animate-float absolute left-10 top-10 h-8 w-8" color="#fde68a" />
          <Reveal>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">{t('cta.title')}</h2>
            <p className="mx-auto mt-3 max-w-md font-medium text-white/90">{t('cta.subtitle')}</p>
            <div className="mt-8 flex justify-center">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }} onClick={onSignIn}
                className="rounded-full bg-white px-8 py-3.5 text-base font-bold text-grape-deep shadow-lg">{t('cta.button')}</motion.button>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-black/5 bg-cream">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-5 py-8 text-center">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-grape text-sm font-bold text-white">B</div>
            <span className="font-display font-semibold text-grape-deep">Bogcha</span>
          </div>
          <p className="text-xs font-medium text-slate-400">© {new Date().getFullYear()} Bogcha · {t('footer.tagline')} · UDE5007CM</p>
        </div>
      </footer>
    </div>
  );
}
