import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  GraduationCap,
  HeartHandshake,
  Lock,
  Route,
  ShieldCheck,
  Sparkles,
  University,
  Users,
  Zap,
} from 'lucide-react';
import Logo from '../../components/Logo';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Smart Routing',
    text: 'AI reads your concern and connects it to exactly the right department or office. No more guessing who to email.',
  },
  {
    icon: Route,
    title: 'One Case, Many Departments',
    text: 'A single case can involve housing, finance and records at once. Every linked department acts on the same thread.',
  },
  {
    icon: Eye,
    title: 'Full Transparency',
    text: 'Follow every action, note and hand-off in a clear timeline from the moment you submit until the case closes.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy by Design',
    text: 'Your full description is not automatically broadcast. Departments receive what they need to resolve your issue.',
  },
  {
    icon: BarChart3,
    title: 'Institutional Insight',
    text: 'Administrators see trends, response times and recurring issues across departments, not just individual cases.',
  },
  {
    icon: Zap,
    title: 'Faster Resolutions',
    text: 'Routing review happens in minutes, not weeks. Deadlines and urgency are detected and flagged automatically.',
  },
];

const STEPS = [
  {
    icon: FileText,
    title: 'Describe the concern',
    text: 'Write it once, in your own words. Attach any document that helps make the case.',
  },
  {
    icon: Route,
    title: 'UniResolve routes it',
    text: 'The platform analyses the text, classifies the category and links the relevant departments.',
  },
  {
    icon: Building2,
    title: 'Departments respond',
    text: 'Each linked department acts and posts updates. Their progress is visible on your timeline.',
  },
  {
    icon: CheckCircle2,
    title: 'Resolution, tracked',
    text: 'You are notified at every step until the case is resolved and confirmed by you.',
  },
];

const STUDENT_BENEFITS = [
  'No more searching for the right office or email address',
  'One reference number for every concern, forever',
  'Real-time status instead of unanswered follow-ups',
  'Nothing gets lost between departments',
];

const INSTITUTION_BENEFITS = [
  'Recurring issues surface as trends, not isolated emails',
  'Response times measurable per department',
  'Cleaner inboxes and fewer duplicated tickets',
  'A fair, auditable record of every resolution',
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-navy-100/60 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            <a href="#features" className="text-sm font-medium text-navy-500 hover:text-navy-700">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-navy-500 hover:text-navy-700">How it works</a>
            <a href="#benefits" className="text-sm font-medium text-navy-500 hover:text-navy-700">Benefits</a>
            <a href="#privacy" className="text-sm font-medium text-navy-500 hover:text-navy-700">Privacy</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/login" className="btn-ghost">Sign in</Link>
            <Link to="/register" className="btn-primary">Get Started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-teal-100/60 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-40 top-64 h-[360px] w-[360px] rounded-full bg-navy-50 blur-3xl"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="animate-slide-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-200">
              <Sparkles size={13} /> AI-powered case management for universities
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-navy-700 sm:text-5xl">
              Every Student Concern Deserves a{' '}
              <span className="bg-gradient-to-r from-teal-600 to-teal-400 bg-clip-text text-transparent">
                Resolution.
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-navy-400">
              UniResolve unites every department behind a single student case file. Describe
              your concern once, and the platform routes it, tracks it and follows it through
              to a confirmed resolution. No more bouncing between offices.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Get Started <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Sign in to your portal
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-navy-400">
              <span className="inline-flex items-center gap-1.5"><University size={16} className="text-teal-500" /> Built for 12 departments</span>
              <span className="inline-flex items-center gap-1.5"><Users size={16} className="text-teal-500" /> 4,800+ students served</span>
            </div>
          </div>

          {/* Illustration: student connected to departments */}
          <div className="relative animate-fade-in" role="img" aria-label="A student connected to multiple departments through UniResolve">
            <svg viewBox="0 0 420 380" className="w-full max-w-md mx-auto drop-shadow-xl">
              <defs>
                <linearGradient id="heroCard" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#F0F4F9" />
                </linearGradient>
              </defs>
              {/* center hub */}
              <circle cx="210" cy="190" r="46" className="fill-navy-700" />
              <text x="210" y="185" textAnchor="middle" className="fill-white" fontSize="13" fontWeight="700">UniResolve</text>
              <text x="210" y="201" textAnchor="middle" className="fill-teal-300" fontSize="10">AI routing</text>
              {/* student */}
              <g>
                <circle cx="210" cy="38" r="22" className="fill-teal-500" />
                <text x="210" y="44" textAnchor="middle" className="fill-white" fontSize="14" fontWeight="700">You</text>
                <line x1="210" y1="60" x2="210" y2="142" stroke="#14B8A6" strokeWidth="2.5" strokeDasharray="5 5" />
              </g>
              {/* spokes */}
              {[
                { x: 62, y: 130, label: 'Housing' },
                { x: 62, y: 250, label: 'Bursary' },
                { x: 358, y: 130, label: 'Records' },
                { x: 358, y: 250, label: 'Health' },
                { x: 210, y: 330, label: 'ICT' },
              ].map((d) => (
                <g key={d.label}>
                  <line x1={d.x < 210 ? 168 : (d.x > 210 ? 252 : 210)} y1={d.y < 190 ? (d.y === 330 ? 234 : 158) : 222} x2={d.x} y2={d.y + 22} stroke="#8AA9CF" strokeWidth="1.6" strokeDasharray="4 4" />
                  <rect x={d.x - 52} y={d.y} width="104" height="46" rx="10" className="stroke-navy-100" fill="url(#heroCard)" />
                  <text x={d.x} y={d.y + 20} textAnchor="middle" className="fill-navy-600" fontSize="11" fontWeight="600">{d.label}</text>
                  <text x={d.x} y={d.y + 34} textAnchor="middle" className="fill-teal-600" fontSize="9">linked</text>
                </g>
              ))}
              {/* floating status chips */}
              <g className="animate-pulse">
                <rect x="24" y="330" width="86" height="28" rx="14" className="fill-white stroke-navy-100" />
                <circle cx="38" cy="344" r="4" className="fill-teal-500" />
                <text x="48" y="348" className="fill-navy-500" fontSize="9.5" fontWeight="600">Routed</text>
              </g>
              <g className="animate-pulse">
                <rect x="312" y="322" width="86" height="28" rx="14" className="fill-white stroke-navy-100" />
                <circle cx="326" cy="336" r="4" className="fill-amber-400" />
                <text x="336" y="340" className="fill-navy-500" fontSize="9.5" fontWeight="600">In review</text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Features</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-700 sm:text-4xl">
            One platform between students and every office
          </h2>
          <p className="mt-4 text-navy-400">
            UniResolve replaces scattered emails, forms and queues with a single tracked case
            that every department can act on.
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card group p-6 transition-all hover:-translate-y-1 hover:shadow-card-hover">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 transition-colors group-hover:bg-teal-500 group-hover:text-white">
                <Icon size={22} />
              </div>
              <h3 className="mt-4 text-base font-bold text-navy-700">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-navy-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-teal-600">How it works</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-700 sm:text-4xl">
              From description to resolution in four steps
            </h2>
          </div>
          <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative card p-6">
                <span className="absolute right-5 top-5 text-4xl font-extrabold text-navy-50">
                  {i + 1}
                </span>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-700 text-teal-300">
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-700">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-400">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Benefits</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-700 sm:text-4xl">
            Better for students. Better for institutions.
          </h2>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="card p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <GraduationCap size={22} />
              </div>
              <h3 className="text-lg font-bold text-navy-700">For students</h3>
            </div>
            <ul className="mt-5 space-y-3">
              {STUDENT_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-navy-500">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-teal-500" /> {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-600">
                <Building2 size={22} />
              </div>
              <h3 className="text-lg font-bold text-navy-700">For institutions</h3>
            </div>
            <ul className="mt-5 space-y-3">
              {INSTITUTION_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-navy-500">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-teal-500" /> {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Privacy & security */}
      <section id="privacy" className="bg-navy-700 py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-teal-400">Privacy &amp; Security</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Your concern is shared on a need-to-know basis
              </h2>
              <p className="mt-4 leading-relaxed text-navy-100/80">
                When you submit a concern, the complete original text is not automatically
                shared with every department. UniResolve classifies the issue and each linked
                department receives the parts it needs to act. Sensitive details stay under
                your control, and every access is logged.
              </p>
              <ul className="mt-6 space-y-3.5">
                {[
                  'End-to-end case audit trail with timestamps',
                  'Role-based access for students, officers and admins',
                  'Documents stored per case, visible only to linked departments',
                  'Consent recorded at submission, revocable at any time',
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-sm text-navy-100/90">
                    <Lock size={16} className="mt-0.5 shrink-0 text-teal-400" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, t: 'Need-to-know sharing', d: 'Departments see only what their action requires.' },
                { icon: Eye, t: 'Full visibility for you', d: 'You always see everything about your own case.' },
                { icon: Lock, t: 'Access logging', d: 'Every view and action on your case is recorded.' },
                { icon: HeartHandshake, t: 'Fair process', d: 'No concern can be silently dropped or lost.' },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                  <Icon size={22} className="text-teal-400" />
                  <h3 className="mt-3 text-sm font-bold text-white">{t}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-navy-100/70">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-700 to-navy-800 px-8 py-14 text-center shadow-card-hover">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl" aria-hidden="true" />
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Raise your first concern today
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-navy-100/80">
            Create your account in under a minute. Describe the problem once, and let
            UniResolve take it from there.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3 text-base">
              Create your account <ArrowRight size={18} />
            </Link>
            <a href="#features" className="btn-secondary px-6 py-3 text-base">
              Explore features
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-navy-100/70 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-400">
              The unified student grievance and case management platform. One description,
              one case number, every department.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-navy-700">Platform</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-navy-400">
              <li><a href="#features" className="hover:text-teal-600">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-teal-600">How it works</a></li>
              <li><a href="#benefits" className="hover:text-teal-600">Benefits</a></li>
              <li><a href="#privacy" className="hover:text-teal-600">Privacy &amp; Security</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-navy-700">Account</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-navy-400">
              <li><Link to="/login" className="hover:text-teal-600">Sign in</Link></li>
              <li><Link to="/register" className="hover:text-teal-600">Create account</Link></li>
              <li><Link to="/forgot-password" className="hover:text-teal-600">Forgot password</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-navy-700">Support</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-navy-400">
              <li><a href="mailto:support@uniresolve.edu" className="hover:text-teal-600">support@uniresolve.edu</a></li>
              <li><a href="#" className="hover:text-teal-600">Student handbook</a></li>
              <li><a href="#" className="hover:text-teal-600">Terms of use</a></li>
              <li><a href="#" className="hover:text-teal-600">Privacy policy</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-50 py-5 text-center text-xs text-navy-300">
          © {new Date().getFullYear()} UniResolve — UniResolve. Built for students, departments and administrators.
        </div>
      </footer>
    </div>
  );
}
