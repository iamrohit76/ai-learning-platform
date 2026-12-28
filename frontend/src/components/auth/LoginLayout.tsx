import { type ReactNode } from "react";
import {
  Activity,
  BrainCircuit,
  Check,
  MessageCircle,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./LoginLayout.css";

interface LoginLayoutProps {
  children: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  header?: ReactNode;
}

const featurePills = [
  { icon: Target, label: "Adaptive assessments" },
  { icon: BrainCircuit, label: "Personalized AI tutor" },
  { icon: MessageCircle, label: "Real-time feedback" },
];

function LoginLayout({ children, eyebrow, title, description, header }: LoginLayoutProps) {
  return (
    <main className="ls-login-shell min-h-screen w-full bg-white text-slate-900 lg:grid lg:grid-cols-[minmax(0,1.04fr)_minmax(460px,0.96fr)]">
      <section className="ls-login-showcase relative hidden min-h-screen flex-col overflow-hidden px-8 py-8 lg:flex xl:px-14 xl:py-10" aria-label="LearnSphere learning preview">
        <div className="ls-login-mesh" aria-hidden="true" />
        <Link to="/" className="ls-login-brand" aria-label="LearnSphere home">
          <span className="ls-login-brand-mark"><BrainCircuit size={19} strokeWidth={2.2} /></span>
          <span>Learn<span>Sphere</span></span>
        </Link>

        <div className="ls-login-showcase-content">
          <div className="ls-login-kicker"><Sparkles size={14} /> A smarter way to learn</div>
          <h2>Welcome back to<br /><span>smarter learning.</span></h2>
          <p className="ls-login-showcase-copy">
            Your personalized AI-powered learning workspace. Track your courses,
            get instant study support, and see your progress take shape.
          </p>

          <div className="ls-login-previews">
            <article className="ls-login-preview-card ls-login-chat-card">
              <div className="ls-login-preview-heading">
                <span className="ls-login-icon ls-login-icon-indigo"><BrainCircuit size={16} /></span>
                <span><strong>AI Study Assistant</strong><small>Grounded in your course</small></span>
                <i className="ls-login-status-dot" />
              </div>
              <div className="ls-login-chat-question">Can you explain neural networks simply?<span className="ls-login-avatar">A</span></div>
              <div className="ls-login-chat-answer">
                <span className="ls-login-answer-icon"><Sparkles size={12} /></span>
                <p>Think of them like connected layers that learn patterns from examples and use those patterns to make a prediction.</p>
              </div>
              <div className="ls-login-chat-actions"><span>Summarize</span><span>Explain concepts</span><span>Ask a follow-up</span></div>
            </article>

            <article className="ls-login-preview-card ls-login-chart-card">
              <div className="ls-login-chart-heading">
                <span><strong>Your learning rhythm</strong><small>Weekly activity preview</small></span>
                <span className="ls-login-preview-tag">Preview</span>
              </div>
              <div className="ls-login-chart" role="img" aria-label="Weekly learning activity and progress trend">
                <svg viewBox="0 0 220 100" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="login-focus-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6257e8" stopOpacity=".18" />
                      <stop offset="100%" stopColor="#6257e8" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="login-progress-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity=".15" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[18, 42, 66].map((y) => (
                    <line key={y} x1="8" y1={y} x2="214" y2={y} stroke="#edf0f7" strokeDasharray="3 4" />
                  ))}
                  <path d="M10 67 C22 57 29 54 43 55 S67 61 76 48 S101 31 109 38 S132 48 142 33 S164 24 175 29 S198 18 212 21 V78 H10 Z" fill="url(#login-focus-fill)" />
                  <path d="M10 72 C24 69 31 66 43 64 S65 56 76 60 S98 48 109 51 S131 44 142 46 S163 37 175 39 S198 28 212 27 V78 H10 Z" fill="url(#login-progress-fill)" />
                  <path d="M10 67 C22 57 29 54 43 55 S67 61 76 48 S101 31 109 38 S132 48 142 33 S164 24 175 29 S198 18 212 21" fill="none" stroke="#6257e8" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                  <path d="M10 72 C24 69 31 66 43 64 S65 56 76 60 S98 48 109 51 S131 44 142 46 S163 37 175 39 S198 28 212 27" fill="none" stroke="#06b6d4" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  <g fill="#94a3b8" fontSize="8" textAnchor="middle">
                    <text x="10" y="94">M</text><text x="43" y="94">T</text><text x="76" y="94">W</text>
                    <text x="109" y="94">T</text><text x="142" y="94">F</text><text x="175" y="94">S</text><text x="212" y="94">S</text>
                  </g>
                </svg>
              </div>
              <div className="ls-login-chart-caption"><Activity size={12} /> Progress, one session at a time</div>
            </article>

            <div className="ls-login-float-note"><Sparkles size={14} /> Learning, made personal</div>
          </div>

          <ul className="ls-login-feature-pills">
            {featurePills.map(({ icon: Icon, label }) => (
              <li key={label}><span><Icon size={14} /></span>{label}<Check size={12} /></li>
            ))}
          </ul>
        </div>

        <p className="ls-login-showcase-footer"><span className="ls-login-footer-dot" /> Learn at your pace. Keep growing.</p>
      </section>

      <section className="ls-login-main flex min-h-screen items-center justify-center bg-white px-5 py-8 sm:px-8">
        <div className="ls-login-main-inner w-full max-w-[460px]">
          <div className="ls-login-mobile-brand">
            <Link to="/" className="ls-login-brand" aria-label="LearnSphere home">
              <span className="ls-login-brand-mark"><BrainCircuit size={18} strokeWidth={2.2} /></span>
              <span>Learn<span>Sphere</span></span>
            </Link>
            <span>Learning, reimagined.</span>
          </div>

          <div className="ls-login-card rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_24px_65px_rgba(15,23,42,0.09)] sm:p-8">
            <div className="ls-login-card-glow" aria-hidden="true" />
            <div className="ls-login-card-content">
              <div className="auth-card-heading ls-login-heading">
                <p className="auth-eyebrow">{eyebrow}</p>
                <h1>{title}</h1>
                <p className="auth-description">{description}</p>
              </div>
              {header}
              {children}
            </div>
          </div>

          <footer className="ls-login-footer">
            <span>© {new Date().getFullYear()} LearnSphere Inc.</span>
            <span>All rights reserved</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

export default LoginLayout;
