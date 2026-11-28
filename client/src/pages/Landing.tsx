import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Menu,
  Shield,
  Sparkles,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  X,
  ArrowRight,
  HeartHandshake,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface StatItem {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
}

interface StepItem {
  step: string;
  title: string;
  description: string;
}

interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
  context: string;
  initials: string;
}

const STATS: StatItem[] = [
  { label: 'Career Returners', value: '10,000+', icon: Users },
  { label: 'Partner Companies', value: '500+', icon: Building2 },
  { label: 'Placement Success Rate', value: '95%', icon: Award },
  { label: 'Active Returnships', value: '1,200+', icon: Briefcase },
];

const FEATURES: FeatureItem[] = [
  {
    title: 'Skill Assessment',
    description:
      'Benchmark your strengths with role-specific assessments and earn verified badges that prove your readiness today.',
    icon: Award,
    colorClass: 'bg-primary-100 text-primary-700',
  },
  {
    title: 'Career Gap Support',
    description:
      'Reframe caregiving, health, or sabbatical breaks into compelling growth stories with structured profile guidance.',
    icon: Shield,
    colorClass: 'bg-accent-100 text-accent-700',
  },
  {
    title: 'Returnship Programs',
    description:
      'Access dedicated 12–16 week paid returnships featuring mentorship, onboarding ramps, and full-time conversion paths.',
    icon: BookOpen,
    colorClass: 'bg-indigo-100 text-indigo-700',
  },
  {
    title: 'AI-Powered Matching',
    description:
      'Intelligent Gemini-powered matching connects your transferable skills and ambitions with inclusive employers.',
    icon: Sparkles,
    colorClass: 'bg-amber-100 text-amber-700',
  },
];

const CANDIDATE_STEPS: StepItem[] = [
  {
    step: '01',
    title: 'Build Your Comeback Profile',
    description:
      'Share your prior experience, highlight skills gained during your career break, and set your target roles and flexibility needs.',
  },
  {
    step: '02',
    title: 'Validate & Refresh Skills',
    description:
      'Complete quick skill assessments, showcase recent portfolio projects, and get AI feedback to sharpen your positioning.',
  },
  {
    step: '03',
    title: 'Match & Launch Your Return',
    description:
      'Connect directly with vetted employers offering supportive returnships and flexible full-time opportunities.',
  },
];

const EMPLOYER_STEPS: StepItem[] = [
  {
    step: '01',
    title: 'Create Your Employer Brand',
    description:
      'Highlight your inclusive culture, returnship structure, mentorship support, and flexible workplace benefits.',
  },
  {
    step: '02',
    title: 'Post Returnships & Roles',
    description:
      'Publish returnship cohorts or direct roles specifying core skills, onboarding support, and growth pathways.',
  },
  {
    step: '03',
    title: 'Hire Assessment-Vetted Talent',
    description:
      'Review AI-ranked returners with proven experience, verified skill scores, and high retention potential.',
  },
];

const TESTIMONIALS: TestimonialItem[] = [
  {
    quote:
      'After four years away for family caregiving, traditional job boards filtered me out automatically. SkillBridge helped me showcase my architecture projects and land a Senior Product Engineer returnship in five weeks.',
    name: 'Priya Nair',
    role: 'Senior Software Engineer at CloudScale',
    context: 'Returned after a 4-year career break',
    initials: 'PN',
  },
  {
    quote:
      'The skill assessment gave me my confidence back. Seeing verified scores alongside my past leadership experience completely changed how recruiters responded to my profile.',
    name: 'Marcus Vance',
    role: 'Data Analytics Lead at FinPulse',
    context: 'Returned after a 2.5-year sabbatical',
    initials: 'MV',
  },
  {
    quote:
      'Our returnship cohorts through SkillBridge have our highest 18-month retention rate. The candidates bring deep maturity, fresh perspective, and immediate day-one impact.',
    name: 'Elena Rostova',
    role: 'VP of Engineering at Horizon Health',
    context: 'Hired 14 returners via SkillBridge',
    initials: 'ER',
  },
];

const Landing: React.FC = () => {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'candidate' | 'employer'>('candidate');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleGoToRole = (role: 'candidate' | 'employer') => {
    switchRole(role);
    navigate(role === 'employer' ? '/employer/dashboard' : '/candidate/dashboard');
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 scroll-smooth">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-accent-600 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Skill<span className="text-primary-600">Bridge</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-primary-600"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-primary-600"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('testimonials')}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-primary-600"
            >
              Stories
            </button>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => handleGoToRole('candidate')}
              className="px-4 py-2 text-sm font-semibold text-primary-700 bg-primary-50 rounded-xl hover:bg-primary-100 transition-all"
            >
              Candidate View
            </button>
            <button
              type="button"
              onClick={() => handleGoToRole('employer')}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary-600 rounded-xl hover:bg-primary-700 transition-all shadow-sm"
            >
              Employer View
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('testimonials')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Stories
              </button>
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleGoToRole('candidate');
                  }}
                  className="w-full py-2.5 text-center text-sm font-semibold text-primary-700 bg-primary-50 rounded-xl"
                >
                  Candidate View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleGoToRole('employer');
                  }}
                  className="w-full py-2.5 text-center text-sm font-semibold text-white bg-primary-600 rounded-xl shadow-sm"
                >
                  Employer View
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-700 to-indigo-800 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-accent-400 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-primary-300 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-medium text-primary-100 backdrop-blur-sm">
              <HeartHandshake className="h-4 w-4 text-accent-300" />
              <span>The Career Comeback & Returnship Platform</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Bridge Your Career Gap.{' '}
              <span className="bg-gradient-to-r from-accent-300 to-primary-200 bg-clip-text text-transparent">
                Own Your Comeback.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-primary-100 sm:text-xl">
              SkillBridge empowers talented professionals returning from caregiving, health, or
              personal breaks to validate their skills, connect with inclusive employers, and
              thrive in structured returnship programs.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button
                type="button"
                onClick={() => handleGoToRole('candidate')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent-500 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-accent-900/30 transition-all hover:bg-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-300 sm:w-auto"
              >
                <UserCheck className="h-5 w-5" />
                Explore as Candidate
              </button>
              <button
                type="button"
                onClick={() => handleGoToRole('employer')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/40 sm:w-auto"
              >
                <Briefcase className="h-5 w-5" />
                Explore as Employer
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-primary-100">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-accent-300" />
                Gap-friendly profiles
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-accent-300" />
                AI skill verification
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-accent-300" />
                Paid returnship cohorts
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="card flex flex-col items-center p-6 text-center transition-transform hover:-translate-y-0.5"
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-600">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-primary-600">
              Built for Career Transitions
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to relaunch with confidence
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Traditional resumes penalize career breaks. SkillBridge highlights what you can
              deliver today and pairs you with teams eager for experienced talent.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="card flex flex-col p-6 transition-all hover:border-primary-200 hover:shadow-md"
                >
                  <div
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${feature.colorClass}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section (Tabbed) */}
      <section id="how-it-works" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-primary-600">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              A clear path forward for returners and employers
            </h2>

            {/* Tab Switcher */}
            <div className="mt-8 inline-flex rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveTab('candidate')}
                className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
                  activeTab === 'candidate'
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="h-4 w-4" />
                For Candidates
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('employer')}
                className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
                  activeTab === 'employer'
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-4 w-4" />
                For Employers
              </button>
            </div>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {(activeTab === 'candidate' ? CANDIDATE_STEPS : EMPLOYER_STEPS).map((item) => (
              <div key={item.step} className="card relative p-8">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-600 text-sm font-bold text-white">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-accent-600">
              Comeback Stories
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Trusted by returners and inclusive hiring leaders
            </h2>
          </div>

          <div className="mt-14 grid gap-8 lg:grid-cols-3">
            {TESTIMONIALS.map((testimonial) => (
              <div key={testimonial.name} className="card flex flex-col justify-between p-7">
                <div>
                  <div className="mb-4 flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">"{testimonial.quote}"</p>
                </div>

                <div className="mt-6 flex items-center gap-3.5 border-t border-slate-100 pt-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-600 to-accent-600 text-sm font-bold text-white">
                    {testimonial.initials}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{testimonial.name}</div>
                    <div className="text-xs font-medium text-slate-600">{testimonial.role}</div>
                    <div className="mt-0.5 text-xs font-medium text-accent-700">
                      {testimonial.context}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-r from-primary-700 via-primary-600 to-accent-600 px-6 py-14 text-center text-white shadow-xl sm:px-12">
          <div className="mx-auto max-w-2xl">
            <TrendingUp className="mx-auto mb-4 h-10 w-10 text-accent-200" />
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Ready to write your next chapter?
            </h2>
            <p className="mt-4 text-base text-primary-100 sm:text-lg">
              Join thousands of professionals turning career pauses into powerful comebacks, or
              partner with SkillBridge to tap into an overlooked pool of senior talent.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button
                type="button"
                onClick={() => handleGoToRole('candidate')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-primary-700 shadow-sm transition hover:bg-primary-50 sm:w-auto"
              >
                Start as Candidate
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleGoToRole('employer')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20 sm:w-auto"
              >
                Explore as Employer
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-primary-600" />
            <span className="font-bold text-slate-900">SkillBridge</span>
            <span className="text-sm text-slate-500">· Empowering Career Comebacks</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-600">
            <button
              type="button"
              onClick={() => handleGoToRole('candidate')}
              className="hover:text-primary-600"
            >
              Candidate View
            </button>
            <button
              type="button"
              onClick={() => handleGoToRole('employer')}
              className="hover:text-primary-600"
            >
              Employer View
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
