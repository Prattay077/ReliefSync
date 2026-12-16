import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Database, GraduationCap, KeyRound, LogIn, ScrollText, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/brand/Logo';
import { Button } from '../components/ui/Button';
import { ParticleField } from './landing/ParticleField';
import { HeroVisual } from './landing/HeroVisual';
import { ArchitectureSection, FeatureBento, MetricsStrip, RolesSection, WorkflowSection } from './landing/Sections';
import { EASE } from '../utils/motion';
import { cx } from '../utils/helpers';
import './landing/welcome.css';

const HEADLINE = ['The', 'right', 'help', 'to', 'the', 'right', 'shelter,'];
const HEADLINE_ACCENT = ['in', 'sync.'];

const NAV_LINKS = [
  { href: '#platform', label: 'Platform' },
  { href: '#workflow', label: 'Workflow' },
  { href: '#architecture', label: 'Architecture' },
  { href: '#roles', label: 'Roles' },
];

export function WelcomePage() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const heroFade = useTransform(scrollY, [0, 500], [1, 0.25]);
  const heroShift = useTransform(scrollY, [0, 500], [0, 60]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="landing">
      <div className="landing__bg" aria-hidden="true">
        <div className="aurora aurora--1" />
        <div className="aurora aurora--2" />
        <div className="aurora aurora--3" />
        <div className="landing__grid" />
        <ParticleField className="landing__particles" />
        <div className="landing__noise" />
      </div>

      <header className={cx('landing-nav', scrolled && 'is-scrolled')}>
        <div className="landing-nav__inner">
          <Link to="/" aria-label="ReliefSync home">
            <Logo size={30} />
          </Link>
          <nav className="landing-nav__links" aria-label="Sections">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="landing-nav__actions">
            <Button variant="ghost" size="sm" to="/login" leftIcon={<LogIn />}>
              Sign in
            </Button>
            <Button variant="primary" size="sm" to="/register" rightIcon={<ArrowRight />}>
              Get started
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <motion.div className="hero__copy" style={{ opacity: heroFade, y: heroShift }}>
            <motion.a
              href="#workflow"
              className="hero__pill"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <span className="hero__pill-tag">
                <GraduationCap aria-hidden="true" /> Course project
              </span>
              <span>Disaster relief management system</span>
              <ArrowRight className="hero__pill-arrow" aria-hidden="true" />
            </motion.a>

            <h1 className="hero__title" aria-label="The right help to the right shelter, in sync.">
              {HEADLINE.map((w, i) => (
                <Word key={w + i} delay={0.15 + i * 0.07}>
                  {w}
                </Word>
              ))}
              <br className="hero__br" />
              {HEADLINE_ACCENT.map((w, i) => (
                <Word key={w + i} delay={0.45 + i * 0.08} accent>
                  {w}
                </Word>
              ))}
            </h1>

            <motion.p
              className="hero__subtitle"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.75 }}
            >
              ReliefSync brings shelters, families, inventory, requests, donations and distributions into one system, with
              a MySQL database and role-based access.
            </motion.p>

            <motion.div
              className="hero__ctas"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.9 }}
            >
              <Button variant="primary" size="lg" to="/login" rightIcon={<ArrowRight />} className="hero__cta-main">
                Launch console
              </Button>
              <Button variant="secondary" size="lg" to="/register">
                Create an account
              </Button>
            </motion.div>

            <motion.ul
              className="hero__trust"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 1.05 } } }}
            >
              {[
                { icon: KeyRound, label: 'JWT authentication' },
                { icon: ShieldCheck, label: 'Role-based access' },
                { icon: Database, label: 'ACID transactions' },
                { icon: ScrollText, label: 'Audit log' },
              ].map((t) => (
                <motion.li
                  key={t.label}
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}
                >
                  <t.icon aria-hidden="true" />
                  {t.label}
                </motion.li>
              ))}
            </motion.ul>
          </motion.div>

          <HeroVisual />
        </section>

        <div className="landing-container">
          <MetricsStrip />
          <FeatureBento />
          <WorkflowSection />
          <ArchitectureSection />
          <RolesSection />

          <motion.section
            className="cta"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <div className="cta__glow" aria-hidden="true" />
            <div className="cta__rings" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="section-eyebrow">Get started</span>
            <h2 className="cta__title">
              One sign-in.
              <br />
              <span className="text-gradient">Your own workspace.</span>
            </h2>
            <p className="cta__text">
              Sign in to your workspace, or register as a volunteer or donor. Volunteer accounts need admin approval.
            </p>
            <div className="hero__ctas" style={{ justifyContent: 'center' }}>
              <Button variant="primary" size="lg" to="/login" rightIcon={<ArrowRight />}>
                Launch console
              </Button>
              <Button variant="secondary" size="lg" to="/register">
                Join as volunteer or donor
              </Button>
            </div>
          </motion.section>
        </div>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer__inner">
          <div>
            <Logo size={26} />
            <p>Disaster relief coordination for shelters, supplies and people.</p>
          </div>
          <nav aria-label="Footer">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
            <Link to="/login">Sign in</Link>
          </nav>
          <p className="landing-footer__copy">© {new Date().getFullYear()} ReliefSync · Disaster Relief Management System</p>
        </div>
      </footer>
    </div>
  );
}

function Word({ children, delay, accent = false }) {
  return (
    <span className="hero__word-mask">
      <motion.span
        className={cx('hero__word', accent && 'text-gradient')}
        initial={{ y: '110%', opacity: 0 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.8, ease: EASE, delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default WelcomePage;
