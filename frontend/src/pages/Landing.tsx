import { lazy, Suspense, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  ArrowUp,
  Compass,
  GraduationCap,
  Menu,
  MessageCircle,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { useTypewriterText } from "../hooks/useTypewriterText";
import PublicCatalog from "../components/PublicCatalog";
import { About, Contact, MoreFeatures } from "../components/LandingSections";
import "./Landing.css";

const LandingCharts = lazy(() => import("./LandingCharts"));
const heroHeadlinePrompts = ["Achieve more.", "Grow faster.", "Go further."];

function useScrollReveal() {
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(".ls-scroll-reveal"),
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sections.forEach((section) => section.classList.add("is-visible"));
      return;
    }
    if (!("IntersectionObserver" in window)) {
      sections.forEach((section) => section.classList.add("is-visible"));
      return;
    }

    document.documentElement.classList.add("ls-reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" },
    );

    sections.forEach((section) => {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.85) {
        section.classList.add("is-visible");
      } else {
        observer.observe(section);
      }
    });

    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("ls-reveal-ready");
    };
  }, []);
}

const faqs = [
  {
    question: "What is LearnSphere?",
    answer:
      "LearnSphere brings courses, AI study support, assessments, and learning progress together in one place for students, instructors, and education teams.",
  },
  {
    question: "Can I use LearnSphere as a student or an instructor?",
    answer:
      "Yes. Choose Student or Instructor during registration. Students can enroll and practice, while instructors can organize lessons, publish materials and review class performance.",
  },
  {
    question: "How does the AI study assistant help?",
    answer:
      "The assistant can help explain concepts and support study sessions. When course materials are available, it can use them as context and let you know when an answer is not covered there.",
  },
  {
    question: "Are quiz results and progress tracked?",
    answer:
      "Quiz attempts and lesson progress are saved to your account so you can revisit results and see your learning activity over time.",
  },
  { question: "How do I register?", answer: "Choose Get started, enter your details, then use the verification email to confirm your account." },
  { question: "How do I enroll in a course?", answer: "Sign in as a student, open Explore Courses, select a course and choose Enroll. Find it again in My Courses." },
  { question: "How can I track my progress?", answer: "Open Progress & Analytics in the student portal to check completed lessons and course progress." },
  { question: "How do I complete an assessment?", answer: "Open Quizzes & Assessments, read the instructions and start an attempt. Review your answers and submit before any timer expires." },
  { question: "How do I obtain a certificate?", answer: "Complete all published lessons, then open My Certificates to claim, print or save your certificate as a PDF." },
  { question: "How do instructors manage courses?", answer: "Use the instructor portal to organize modules, upload resources, create quizzes and submit courses for approval." },
];

const navigation = [["home", "Home"], ["courses", "Explore Courses"], ["features", "Features"], ["about", "About Us"], ["contact", "Contact Us"]];

function featureLink(path: string, role?: string) {
  const target = path.split("/")[1];
  if (!role) return target === "student" ? "/login" : "/login?portal=" + target;
  if (target === role) return path;
  if (path === "/student/notifications") return "/" + role + "/notifications";
  if (role === "admin" && path === "/instructor/courses") return "/admin/courses";
  if (role === "admin" && path === "/instructor/performance") return "/admin/analytics";
  return "/" + role + "/dashboard";
}

function Landing({ role: storedRole }: { role?: string }) {
  const role = storedRole && ["student", "instructor", "admin"].includes(storedRole) ? storedRole : undefined;
  const start = role ? "/" + role + "/dashboard" : "/register";
  const [current, setCurrent] = useState("home");
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const sections = navigation.map(([id]) => document.getElementById(id));
    const track = () => {
      setCompact(window.scrollY > 48);
      let active = "home";
      for (const section of sections) {
        if (section && section.getBoundingClientRect().top <= 140) active = section.id;
      }
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) active = "contact";
      setCurrent(active);
    };
    const jump = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target instanceof HTMLDetailsElement) target.open = true;
      target?.scrollIntoView();
    };
    jump();
    track();
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("hashchange", jump);
    return () => {
      window.removeEventListener("scroll", track);
      window.removeEventListener("hashchange", jump);
    };
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const heroHeadline = useTypewriterText(heroHeadlinePrompts);
  useScrollReveal();

  const closeMenu = () => setMenuOpen(false);

  return (
    <main id="home" className="ls-landing pt-[86px] max-[820px]:pt-[78px]">
      <header className={compact ? "ls-nav is-compact" : "ls-nav"}>
        <div className="ls-nav-inner">
          <a className="ls-brand" href="/" aria-label="LearnSphere home" onClick={closeMenu}>
            <span className="ls-brand-mark"><Sparkles size={19} strokeWidth={2.2} /></span>
            <span>Learn<span>Sphere</span></span>
          </a>

          <button
            type="button"
            className="ls-menu-toggle"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <nav id="primary-navigation" className={`ls-nav-links${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
            {navigation.map(([id,label]) => <a key={id} href={"#" + id} aria-current={current === id ? "location" : undefined} onClick={closeMenu}>{label}</a>)}
            <div className="ls-nav-mobile-actions">
              {!role && <a className="ls-button ls-button-secondary" href="/login">Log in</a>}
              <a className="ls-button ls-button-primary" href={start}>{role ? "Dashboard" : "Get started free"} <ArrowRight size={16} /></a>
            </div>
          </nav>

          <div className="ls-nav-actions">
            {!role && <a className="ls-nav-login" href="/login">Log in</a>}
            <a className="ls-button ls-button-primary ls-button-nav" href={start}>
              {role ? "Dashboard" : "Get started free"} <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </header>

      <section className="ls-hero" aria-labelledby="hero-title">
        <div className="ls-hero-glow ls-hero-glow-one" />
        <div className="ls-hero-glow ls-hero-glow-two" />
        <div className="ls-hero-copy">
          <div className="ls-eyebrow"><Sparkles size={14} /> AI-powered learning & assessment platform</div>
          <h1 id="hero-title">
            Learn smarter.<br />
            <span className="ls-typewriter-word" aria-hidden="true">{heroHeadline}</span>
            <span className="sr-only">Achieve more.</span>
          </h1>
          <p className="ls-hero-description">
            A more personal way to learn, teach, and grow. Bring your courses,
            AI study support, and progress into one thoughtful learning space.
          </p>
          <div className="ls-hero-actions">
            <a className="ls-button ls-button-primary ls-button-large" href={start}>
              {role ? "Dashboard" : "Get started free"} <ArrowRight size={18} />
            </a>
            <a className="ls-button ls-button-secondary ls-button-large" href="#courses">
              <Play size={15} fill="currentColor" /> Explore courses
            </a>
          </div>
          <div className="ls-hero-note">
            <span className="ls-note-check"><Check size={13} /></span>
            <span>For curious learners and the people who teach them</span>
            <span className="ls-note-divider" />
            <span>Built for steady progress</span>
          </div>
        </div>

        <div className="ls-preview" aria-label="LearnSphere product preview">
          <div className="ls-preview-grid" />
          <div className="ls-float-label ls-float-label-left"><span><Sparkles size={14} /></span> Learning, made personal</div>
          <div className="ls-float-label ls-float-label-right"><span><TrendingUp size={14} /></span> Progress you can see</div>

          <article className="ls-preview-card ls-assistant-card">
            <div className="ls-card-topline">
              <div className="ls-card-icon ls-card-icon-indigo"><BrainCircuit size={17} /></div>
              <div><strong>AI Study Assistant</strong><small>Grounded in your learning</small></div>
              <span className="ls-live-dot" aria-label="Ready" />
            </div>
            <div className="ls-chat-question">
              <span>Can you explain neural networks simply?</span>
              <span className="ls-avatar ls-avatar-student">A</span>
            </div>
            <div className="ls-chat-answer">
              <span className="ls-answer-mark"><Sparkles size={13} /></span>
              <p>Think of them like connected layers that learn patterns from examples, then use those patterns to make a prediction.</p>
            </div>
            <div className="ls-assistant-actions">
              <span>Summarize</span><span>Explain concepts</span><span>Ask a follow-up</span>
            </div>
          </article>

          <article className="ls-preview-card ls-analytics-card">
            <div className="ls-analytics-heading">
              <div><strong>Your learning rhythm</strong><small>Weekly activity preview</small></div>
              <span className="ls-preview-tag">Preview</span>
            </div>
            <div className="ls-chart-wrap">
              <Suspense fallback={<div className="ls-chart-skeleton" aria-label="Loading chart preview" />}>
                <LandingCharts variant="compact" />
              </Suspense>
            </div>
            <div className="ls-chart-legend"><span><i className="legend-indigo" /> Focus time</span><span><i className="legend-cyan" /> Learning activity</span></div>
          </article>

          <article className="ls-preview-card ls-quiz-card">
            <div className="ls-quiz-card-title"><span className="ls-card-icon ls-card-icon-cyan"><Target size={17} /></span><div><strong>Quick knowledge check</strong><small>Neural networks · Question 4 of 8</small></div><span className="ls-quiz-level">Practice</span></div>
            <p className="ls-quiz-question">What helps a neural network learn from examples?</p>
            <div className="ls-quiz-options">
              <span><i /> More training examples</span>
              <span className="is-selected"><i><Check size={10} /></i> Adjusting its connections</span>
            </div>
            <div className="ls-quiz-bottom"><span><ShieldCheck size={13} /> Feedback after you answer</span><ArrowRight size={15} /></div>
          </article>
        </div>
        <a className="ls-scroll-cue" href="#features"><ArrowDown size={15} /> Explore the platform</a>
      </section>

      <section className="ls-audience-strip ls-scroll-reveal" aria-label="LearnSphere for everyone">
        <span>One platform for the full learning journey</span>
        <div><span><GraduationCap size={17} /> Students</span><i /><span><BookOpen size={16} /> Instructors</span><i /><span><ShieldCheck size={16} /> Learning teams</span></div>
      </section>

      <PublicCatalog role={role}/>

      <section className="ls-section ls-features ls-scroll-reveal" id="features">
        <div className="ls-section-heading">
          <span className="ls-section-kicker">A better way to make progress</span>
          <h2>Everything learning needs.<br /><span>Nothing getting in the way.</span></h2>
          <p>Study with clarity, teach with confidence, and see how far you have come.</p>
        </div>
        <div className="ls-feature-grid">
          <article className="ls-feature-card ls-feature-card-large">
            <span className="ls-feature-icon feature-purple"><BrainCircuit size={21} /></span>
            <span className="ls-feature-index">01 / PERSONALIZED SUPPORT</span>
            <h3>An AI study partner, right when you need one.</h3>
            <p>Get clear explanations, useful summaries, and a place to ask the next question as you learn.</p>
            <a href={featureLink("/student/ai-assistant", role)}>Meet your study assistant <ArrowUpRight size={15} /></a>
            <div className="ls-feature-visual ls-mini-conversation">
              <div><span className="ls-mini-spark"><Sparkles size={13} /></span><span>Explain this in simpler terms</span></div>
              <div className="ls-mini-response">Let’s break it into three small ideas…</div>
            </div>
          </article>
          <article className="ls-feature-card">
            <span className="ls-feature-icon feature-cyan"><Target size={21} /></span>
            <span className="ls-feature-index">02 / ACTIVE RECALL</span>
            <h3>Practice that makes knowledge stick.</h3>
            <p>Take focused quizzes and review feedback that helps you understand, not just score.</p>
            <a href={featureLink("/student/quizzes", role)}>Explore assessments <ArrowUpRight size={15} /></a>
            <div className="ls-feature-visual ls-mini-progress"><span><Check size={13} /></span><div><b>Concept check</b><small>One step at a time</small></div><span className="ls-mini-arrow"><ArrowRight size={15} /></span></div>
          </article>
          <article className="ls-feature-card">
            <span className="ls-feature-icon feature-blue"><TrendingUp size={21} /></span>
            <span className="ls-feature-index">03 / CLEAR PROGRESS</span>
            <h3>See the effort behind every milestone.</h3>
            <p>Follow course progress, lesson completion, quiz results, and your learning rhythm.</p>
            <a href={featureLink("/student/progress", role)}>See your progress <ArrowUpRight size={15} /></a>
            <div className="ls-feature-visual ls-mini-bars"><span style={{ height: "30%" }} /><span style={{ height: "45%" }} /><span style={{ height: "38%" }} /><span style={{ height: "68%" }} /><span style={{ height: "53%" }} /><span style={{ height: "86%" }} /><span style={{ height: "72%" }} /><i>Learning activity</i></div>
          </article>
        </div>
        <MoreFeatures route={path => featureLink(path, role)}/>
      </section>

      <section className="ls-showcase ls-showcase-ai ls-scroll-reveal" id="students">
        <div className="ls-showcase-inner">
          <div className="ls-showcase-copy">
            <span className="ls-section-kicker">For students</span>
            <h2>Make room for the<br /><span>“now I get it” moments.</span></h2>
            <p>Ask the AI Study Assistant a course question, get a step-by-step explanation and turn a difficult topic into focused practice.</p>
            <ul className="ls-check-list">
              <li><Check size={15} /> Ask questions as you study</li>
              <li><Check size={15} /> Pick up where you left off</li>
              <li><Check size={15} /> Understand your progress over time</li>
            </ul>
            <a className="ls-button ls-button-primary" href={featureLink("/student/ai-assistant", role)}>{role && role !== "student" ? "Open dashboard" : "Try AI Assistant"} <ArrowRight size={16} /></a>
          </div>
          <div className="ls-showcase-art ls-ai-art">
            <div className="ls-orbit ls-orbit-one" /><div className="ls-orbit ls-orbit-two" />
            <div className="ls-ai-window">
              <div className="ls-window-top"><div className="ls-window-dots"><i /><i /><i /></div><span>Study session</span><span className="ls-grounded"><span /> Course-aware</span></div>
              <div className="ls-window-course"><span className="ls-course-icon"><BookOpen size={18} /></span><div><small>YOUR COURSE</small><b>Introduction to Data Science</b></div><ChevronDown size={15} /></div>
              <div className="ls-window-prompt"><span>Could you help me understand overfitting?</span><i className="ls-avatar">A</i></div>
              <div className="ls-window-reply"><span className="ls-ai-avatar"><Sparkles size={14} /></span><div><b>A simple way to think about it</b><p>Imagine memorizing the examples instead of learning the pattern. The model does great on practice data, but struggles with new questions.</p><span className="ls-source-note"><ShieldCheck size={12} /> Connected to your course material</span></div></div>
              <div className="ls-window-suggestions"><span>Give me an analogy</span><span>Summarize this</span><span>Ask a new question</span></div>
              <div className="ls-window-input"><span>Ask about this topic…</span><span><ArrowRight size={15} /></span></div>
            </div>
            <div className="ls-ai-sticker"><MessageCircle size={16} /><span>Keep your curiosity going</span></div>
          </div>
        </div>
      </section>

      <section className="ls-showcase ls-showcase-instructor ls-scroll-reveal" id="instructors">
        <div className="ls-showcase-inner ls-showcase-reverse">
          <div className="ls-showcase-copy">
            <span className="ls-section-kicker">For instructors</span>
            <h2>Spend less time managing.<br /><span>More time teaching.</span></h2>
            <p>Organize courses and materials, build assessments, and understand where learners may need an extra nudge.</p>
            <ul className="ls-check-list">
              <li><Check size={15} /> Keep course content in one place</li>
              <li><Check size={15} /> Review and publish assessments on your terms</li>
              <li><Check size={15} /> Follow learner progress with useful analytics</li>
            </ul>
            <a className="ls-button ls-button-secondary" href={featureLink("/instructor/courses", role)}>{role ? "Open your portal" : "Instructor sign in"} <ArrowRight size={16} /></a>
          </div>
          <div className="ls-showcase-art ls-instructor-art">
            <div className="ls-instructor-panel">
              <div className="ls-panel-header"><div><span className="ls-panel-kicker">COURSE OVERVIEW</span><h3>Learning at a glance</h3></div><span className="ls-panel-more">•••</span></div>
              <div className="ls-panel-stat-row"><div><span>Course progress</span><b>Moving forward</b></div><div><span>Recent activity</span><b className="ls-stat-green"><i /> Active</b></div></div>
              <div className="ls-panel-chart"><div className="ls-panel-ylabels"><span>100</span><span>50</span><span>0</span></div><div className="ls-panel-plot"><div /><div /><div /><svg viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 92 C38 74 44 82 72 62 S115 70 144 54 S190 48 217 56 S260 30 290 39 S336 28 365 31 S386 20 400 16" /><path className="ls-panel-line-cyan" d="M0 108 C42 96 51 102 78 90 S125 92 151 77 S191 84 222 64 S258 77 291 58 S334 64 367 48 S387 49 400 37" /></svg><div className="ls-panel-days"><span>Wk 1</span><span>Wk 2</span><span>Wk 3</span><span>Wk 4</span></div></div></div>
              <div className="ls-panel-bottom"><div><span className="ls-panel-mini-icon"><BookOpen size={14} /></span><div><b>Course materials</b><small>Organized for your class</small></div><ArrowUpRight size={14} /></div><div><span className="ls-panel-mini-icon cyan"><Target size={14} /></span><div><b>Assessment drafts</b><small>Review before publishing</small></div><ArrowUpRight size={14} /></div></div>
            </div>
            <div className="ls-instructor-badge"><span><Check size={15} /></span><div><b>Ready when you are</b><small>You stay in control</small></div></div>
          </div>
        </div>
      </section>

      <section className="ls-section ls-how ls-scroll-reveal" id="how-it-works">
        <div className="ls-section-heading">
          <span className="ls-section-kicker">A simple rhythm</span>
          <h2>From first sign-in to<br /><span>your next big idea.</span></h2>
          <p>Start with what you need today. Build your learning routine as you go.</p>
        </div>
        <div className="ls-steps">
          <article><span className="ls-step-number">01</span><span className="ls-step-icon"><Compass size={21} /></span><h3>Find your path</h3><p>Create an account, explore the catalog and enroll in a course that fits your goals.</p></article>
          <article><span className="ls-step-number">02</span><span className="ls-step-icon"><BrainCircuit size={21} /></span><h3>Learn with support</h3><p>Work through lessons and materials, ask AI for guidance and practice with quizzes.</p></article>
          <article><span className="ls-step-number">03</span><span className="ls-step-icon"><TrendingUp size={21} /></span><h3>Keep moving forward</h3><p>Track your progress on the dashboard and claim your certificate when you finish the course.</p></article>
        </div>
      </section>

      <section className="ls-analytics-band ls-scroll-reveal">
        <div className="ls-analytics-inner">
          <div className="ls-analytics-copy">
            <span className="ls-section-kicker">Progress with perspective</span>
            <h2>Little by little<br /><span>adds up to a lot.</span></h2>
            <p>See your learning activity at a glance. Spot your study rhythm, revisit completed lessons, and take the next step with confidence.</p>
            <a className="ls-text-link" href={featureLink("/student/progress", role)}>Make progress your own <ArrowRight size={16} /></a>
          </div>
          <div className="ls-analytics-preview">
            <div className="ls-analytics-preview-head"><div><span className="ls-preview-tag">Illustrative preview</span><h3>A week of learning</h3><p>A steady rhythm, built one session at a time</p></div><span className="ls-analytics-icon"><TrendingUp size={19} /></span></div>
            <div className="ls-analytics-large-chart">
              <Suspense fallback={<div className="ls-chart-skeleton" aria-label="Loading chart preview" />}>
                <LandingCharts variant="large" />
              </Suspense>
            </div>
            <div className="ls-analytics-foot"><span><i /> Learning activity</span><span>Illustration only · Your data stays yours</span></div>
          </div>
        </div>
      </section>

      <About/>

      <section className="ls-section ls-plans ls-scroll-reveal" id="plans">
        <div className="ls-plan-card">
          <div className="ls-plan-spark"><Sparkles size={18} /></div>
          <span className="ls-section-kicker">A good place to begin</span>
          <h2>Your next chapter<br /><span>starts with one step.</span></h2>
          <p>{role ? "Return to your dashboard or explore the latest courses." : "Create a student account and find your first course."}</p>
          <a className="ls-button ls-button-primary ls-button-large" href={start}>{role ? "Dashboard" : "Get started"} <ArrowRight size={17} /></a>
          <a href="#courses" className="ls-button ls-button-secondary ls-button-large mx-2 my-2">Explore courses</a>
          {!role && <span className="ls-plan-login">Already part of LearnSphere? <a href="/login">Log in</a></span>}
          <div className="ls-plan-orb ls-plan-orb-one" /><div className="ls-plan-orb ls-plan-orb-two" />
        </div>
      </section>

      <section className="ls-section ls-faq ls-scroll-reveal" id="faq">
        <div className="ls-faq-intro"><span className="ls-section-kicker">Good to know</span><h2>Questions?<br /><span>We’re here to help.</span></h2><p>Here are a few things people often ask about LearnSphere.</p><a className="ls-text-link" href={start}>{role ? "Dashboard" : "Get started today"} <ArrowRight size={16} /></a></div>
        <div className="ls-faq-list">
          {faqs.map((faq, index) => (
            <article className={`ls-faq-item${openFaq === index ? " is-open" : ""}`} key={faq.question}>
              <h3><button type="button" aria-expanded={openFaq === index} aria-controls={`ls-faq-answer-${index}`} onClick={() => setOpenFaq(openFaq === index ? null : index)}>{faq.question}<ChevronDown size={18} /></button></h3>
              <div className="ls-faq-answer" id={`ls-faq-answer-${index}`} hidden={openFaq !== index}><p>{faq.answer}</p></div>
            </article>
          ))}
        </div>
      </section>

      <Contact/>
      <footer className="ls-footer">
        <div className="ls-footer-main">
          <div className="ls-footer-brand">
            <a className="ls-brand" href="#home" aria-label="LearnSphere home">
              <span className="ls-brand-mark"><Sparkles size={21}/></span>
              <span>Learn<span>Sphere</span></span>
            </a>
            <p>Explore courses, practice new skills and get help from your AI study assistant.</p>
            <a className="ls-footer-ai" href={role && role !== "student" ? "#students" : featureLink("/student/ai-assistant", role)}>
              <BrainCircuit size={17}/> AI Study Assistant <ArrowUpRight size={15}/>
            </a>
          </div>
          <nav className="ls-footer-links" aria-label="Explore LearnSphere">
            <h3>Explore</h3>
            <a href="#courses">Courses</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#students">For students</a>
            <a href="#instructors">For instructors</a>
            <a href="#about">About us</a>
          </nav>
          <nav className="ls-footer-links" aria-label="Account and support">
            <h3>Account &amp; help</h3>
            {role ? <a href={start}>Dashboard</a> : <>
              <a href="/login">Log in</a>
              <a href={start}>Create account</a>
            </>}
            <a href="/forgot-password">Reset password</a>
            <a href="#faq">FAQ</a>
            <a href="#contact">Contact us</a>
          </nav>
          <div className="ls-footer-note">
            <GraduationCap size={30} aria-hidden="true"/>
            <h3>{role ? "Welcome back" : "Ready to learn?"}</h3>
            <p>{role ? "Pick up where you left off in your workspace." : "Create your free account and choose your first course."}</p>
            <a href={start}>{role ? "Dashboard" : "Get started"} <ArrowRight size={16}/></a>
          </div>
        </div>
        <div className="ls-footer-bottom">
          <span>© {new Date().getFullYear()} LearnSphere. All rights reserved.</span>
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms and Conditions</a>
          <a href="#home" className="ls-top">Back to top <ArrowUp size={38}/></a>
        </div>
      </footer>
    </main>
  );
}

export default Landing;
