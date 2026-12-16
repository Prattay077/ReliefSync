import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  Command,
  Database,
  HandHeart,
  House,
  KeyRound,
  Layers,
  MonitorSmartphone,
  PackageCheck,
  ScrollText,
  Server,
  ShieldCheck,
  Truck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCountUp, useSpotlight } from '../../hooks/useUi';
import { EASE } from '../../utils/motion';

const reveal = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

const inView = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-80px' } };

export function SectionHeading({ eyebrow, title, description, align = 'center' }) {
  return (
    <motion.div className={`section-heading section-heading--${align}`} variants={reveal} {...inView}>
      <span className="section-eyebrow">{eyebrow}</span>
      <h2 className="section-title">{title}</h2>
      {description && <p className="section-description">{description}</p>}
    </motion.div>
  );
}

/* ---------------- Metrics strip ---------------- */
const METRICS = [
  { value: 5, label: 'Role-based workspaces', sub: 'Admin → Donor' },
  { value: 18, label: 'API route modules', sub: 'Express · JWT · role checks' },
  { value: 36, label: 'Relational tables', sub: 'MySQL / MariaDB schema' },
  { value: 53, label: 'Foreign keys', sub: '2 views · 1 audit trigger' },
];

export function MetricsStrip() {
  return (
    <motion.section
      className="metrics"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
      aria-label="Platform at a glance"
    >
      {METRICS.map((m) => (
        <Metric key={m.label} {...m} />
      ))}
    </motion.section>
  );
}

function Metric({ value, label, sub }) {
  const [ref, display] = useCountUp(value, { duration: 1.4 });
  return (
    <motion.div className="metric" variants={reveal}>
      <div className="metric__value" ref={ref}>
        {display}
      </div>
      <div className="metric__label">{label}</div>
      <div className="metric__sub">{sub}</div>
    </motion.div>
  );
}

/* ---------------- Feature bento ---------------- */
function BentoCard({ className = '', icon: Icon, title, text, sample = false, children }) {
  const onMove = useSpotlight();
  return (
    <motion.article className={`bento-card spotlight ${className}`} variants={reveal} onMouseMove={onMove}>
      <div className="bento-card__visual">
        {sample && <span className="bento-card__sample">Sample data</span>}
        {children}
      </div>
      <div className="bento-card__text">
        <span className="bento-card__icon" aria-hidden="true">
          <Icon />
        </span>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </motion.article>
  );
}

export function FeatureBento() {
  return (
    <section className="landing-section" id="platform">
      <SectionHeading
        eyebrow="Platform"
        title={
          <>
            Everything a relief operation
            <br />
            <span className="text-gradient">runs on, in one place.</span>
          </>
        }
        description="From registering a family to delivering a bag of rice, every module works on the same database."
      />

      <motion.div
        className="bento"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
      >
        <BentoCard
          className="bento-card--wide"
          icon={House}
          title="Shelter capacity"
          text="Occupancy is updated in the same transaction as the admission, so the count and the record change together."
          sample
        >
          <div className="vis-capacity">
            {[
              { name: 'Central Shelter', pct: 96, used: '480 / 500' },
              { name: 'School Shelter', pct: 74, used: '296 / 400' },
              { name: 'Riverside Camp', pct: 41, used: '123 / 300' },
            ].map((s, i) => (
              <div key={s.name} className="vis-capacity__row">
                <div className="vis-capacity__meta">
                  <span>{s.name}</span>
                  <span className="tabular">{s.used}</span>
                </div>
                <div className="vis-capacity__track">
                  <motion.span
                    className={s.pct >= 90 ? 'is-danger' : s.pct >= 70 ? 'is-warn' : ''}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${s.pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, ease: EASE, delay: 0.2 + i * 0.12 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </BentoCard>

        <BentoCard icon={ClipboardList} title="Request pipeline" text="Shelters raise needs, relief managers approve, and distributions deliver the items.">
          <div className="vis-pipeline">
            {[
              { label: 'Requested', tone: 'warning' },
              { label: 'Approved', tone: 'cyan' },
              { label: 'Delivered', tone: 'success' },
            ].map((s, i) => (
              <motion.span
                key={s.label}
                className={`badge badge--${s.tone}`}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.25, duration: 0.5, ease: EASE }}
              >
                <span className="badge__dot" />
                {s.label}
              </motion.span>
            ))}
          </div>
        </BentoCard>

        <BentoCard icon={PackageCheck} title="Inventory ledger" text="Every stock movement is written as an IN or OUT entry, with the balance it left behind." sample>
          <ul className="vis-ledger">
            {[
              { dir: 'in', item: 'Drinking Water', qty: '+200' },
              { dir: 'out', item: 'Rice (KG)', qty: '−50' },
              { dir: 'in', item: 'Oral Saline', qty: '+120' },
            ].map((l) => (
              <li key={l.item}>
                <span className={`vis-ledger__dir vis-ledger__dir--${l.dir}`}>{l.dir === 'in' ? <ArrowDown /> : <ArrowUp />}</span>
                <span className="vis-ledger__item">{l.item}</span>
                <span className="vis-ledger__qty mono">{l.qty}</span>
              </li>
            ))}
          </ul>
        </BentoCard>

        <BentoCard icon={Users} title="Family registry" text="Households sorted by priority and searchable by code, phone or district." sample>
          <div className="vis-families">
            {['FAM-001', 'FAM-002', 'FAM-003'].map((code, i) => (
              <div key={code} className="vis-families__row">
                <span className="avatar" style={{ '--avatar-size': '26px', '--tone': ['#22d3ee', '#818cf8', '#34d399'][i] }}>
                  {['KU', 'HA', 'RB'][i]}
                </span>
                <span className="mono">{code}</span>
                <span className={`badge badge--sm badge--${['danger', 'serious', 'info'][i]}`}>{['Critical', 'High', 'Medium'][i]}</span>
              </div>
            ))}
          </div>
        </BentoCard>

        <BentoCard icon={HandHeart} title="Donations into stock" text="When a pledge is received, its items are added to that shelter's inventory.">
          <div className="vis-donation">
            <span className="vis-donation__node">Donor</span>
            <span className="vis-donation__line">
              <motion.i
                animate={{ left: ['0%', '100%'], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            </span>
            <span className="vis-donation__node vis-donation__node--accent">Shelter</span>
          </div>
        </BentoCard>

        <BentoCard className="bento-card--wide" icon={ScrollText} title="Audit log" text="Who changed what, and when, for key actions such as admissions, new shelters and account changes." sample>
          <div className="vis-audit mono">
            <div><span className="c-dim">09:41:07</span> <span className="c-cyan">INSERT</span> SHELTER_ADMISSION <span className="c-dim">#118</span></div>
            <div><span className="c-dim">09:41:52</span> <span className="c-green">UPDATE</span> USER <span className="c-dim">#12 set to ACTIVE</span></div>
            <div><span className="c-dim">09:43:18</span> <span className="c-violet">INSERT</span> SHELTER <span className="c-dim">SH-005 created</span></div>
          </div>
        </BentoCard>

        <BentoCard icon={Command} title="Quick navigation" text="Once signed in, press Ctrl K to jump to a page or start an action.">
          <div className="vis-kbd">
            <kbd className="kbd kbd--lg">Ctrl</kbd>
            <span>+</span>
            <kbd className="kbd kbd--lg">K</kbd>
          </div>
        </BentoCard>
      </motion.div>
    </section>
  );
}

/* ---------------- Workflow ---------------- */
const STEPS = [
  { icon: UserPlus, title: 'Register', text: 'Families are registered with a priority, phone and location.', api: 'POST /api/families' },
  { icon: ClipboardList, title: 'Request', text: 'Shelter managers raise itemised relief requests.', api: 'POST /api/requests' },
  { icon: ClipboardCheck, title: 'Approve', text: 'Relief managers approve or cancel each request.', api: 'PUT /api/requests/status' },
  { icon: Truck, title: 'Distribute', text: 'Stock leaves inventory inside a single database transaction.', api: 'POST /api/distributions' },
  { icon: ScrollText, title: 'Audit', text: 'Key actions are written to the audit log for admins to review.', api: 'GET /api/audit-logs' },
];

export function WorkflowSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const width = useTransform(progress, [0, 1], ['0%', '100%']);

  return (
    <section className="landing-section" id="workflow" ref={ref}>
      <SectionHeading
        eyebrow="Workflow"
        title={
          <>
            From registration to delivery,
            <br />
            <span className="text-gradient">one step at a time.</span>
          </>
        }
        description="Each step is an API call that checks the user's token and role. Every stock movement is written to the inventory ledger."
      />

      <div className="workflow">
        <div className="workflow__rail" aria-hidden="true">
          <motion.div className="workflow__rail-fill" style={{ width }} />
        </div>
        <motion.ol
          className="workflow__steps"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12 } } }}
        >
          {STEPS.map((s, i) => (
            <motion.li key={s.title} className="workflow__step" variants={reveal}>
              <span className="workflow__node">
                <s.icon aria-hidden="true" />
                <span className="workflow__num">{String(i + 1).padStart(2, '0')}</span>
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <code className="workflow__api">{s.api}</code>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}

/* ---------------- Architecture ---------------- */
const LAYERS = [
  {
    icon: MonitorSmartphone,
    name: 'Client',
    tech: ['React 19', 'Vite', 'Framer Motion', 'Axios'],
    text: 'Role-aware single-page app with protected routes.',
  },
  {
    icon: Server,
    name: 'API',
    tech: ['Node.js', 'Express 5', 'JWT', 'bcrypt'],
    text: 'Protected endpoints run verifyToken and checkRole before the controller.',
  },
  {
    icon: Database,
    name: 'Data',
    tech: ['MySQL / MariaDB', 'Transactions', 'Trigger', 'Views'],
    text: 'Relational schema, with a transaction around every stock movement.',
  },
];

export function ArchitectureSection() {
  return (
    <section className="landing-section" id="architecture">
      <SectionHeading
        eyebrow="Under the hood"
        title={
          <>
            Three layers,
            <br />
            <span className="text-gradient">one database.</span>
          </>
        }
        description="A React client, a stateless Express API with token sign-in, and a MySQL database whose foreign keys keep records linked."
      />

      <div className="arch">
        <motion.div
          className="arch__layers"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.14 } } }}
        >
          {LAYERS.map((layer, i) => (
            <motion.div key={layer.name} className="arch__layer-wrap" variants={reveal}>
              <div className="arch__layer">
                <div className="arch__layer-head">
                  <span className="arch__layer-icon" aria-hidden="true">
                    <layer.icon />
                  </span>
                  <div>
                    <div className="arch__layer-tier">Tier {i + 1}</div>
                    <h3>{layer.name}</h3>
                  </div>
                </div>
                <p>{layer.text}</p>
                <div className="arch__tech">
                  {layer.tech.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
              {i < LAYERS.length - 1 && (
                <div className="arch__link" aria-hidden="true">
                  <span className="arch__packet" style={{ animationDelay: `${i * 0.6}s` }} />
                  <span className="arch__packet arch__packet--back" style={{ animationDelay: `${i * 0.6 + 1.1}s` }} />
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>

        <motion.div className="arch__code" variants={reveal} {...inView}>
          <div className="arch__code-head">
            <span className="console__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="mono">approve-request.http</span>
            <span className="badge badge--success badge--sm">200 OK</span>
          </div>
          <pre className="code">
            <code>
              <span className="c-violet">PUT</span> <span className="c-text">/api/requests/status</span>
              {'\n'}
              <span className="c-dim">Authorization:</span> <span className="c-green">Bearer eyJhbGciOiJIUzI1NiIs…</span>
              {'\n'}
              <span className="c-dim">Content-Type:</span> application/json
              {'\n\n'}
              {'{'}
              {'\n  '}
              <span className="c-cyan">"request_id"</span>: <span className="c-amber">2041</span>,
              {'\n  '}
              <span className="c-cyan">"status"</span>: <span className="c-green">"APPROVED"</span>
              {'\n}'}
              {'\n\n'}
              <span className="c-dim">{'// → verifyToken ✓  checkRole(1, 3) ✓'}</span>
              {'\n'}
              <span className="c-dim">{'// → UPDATE relief_requests'}</span>
              {'\n'}
              <span className="c-dim">{'//   status, approved_by, approved_at'}</span>
            </code>
          </pre>
          <div className="arch__code-foot">
            <span>
              <KeyRound aria-hidden="true" /> JWT · 1 day expiry
            </span>
            <span>
              <ShieldCheck aria-hidden="true" /> Role-checked
            </span>
            <span>
              <Layers aria-hidden="true" /> Parameterised SQL
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Roles ---------------- */
const ROLE_CARDS = [
  { name: 'Admin', color: 'var(--role-admin)', icon: ShieldCheck, items: ['System-wide dashboard', 'User accounts & audit log', 'All management modules'] },
  { name: 'Shelter Manager', color: 'var(--role-shelter)', icon: House, items: ['Register & admit families', 'Raise relief requests', 'Track shelter stock'] },
  { name: 'Relief Manager', color: 'var(--role-relief)', icon: ClipboardCheck, items: ['Approve request queue', 'Dispatch distributions', 'Receive donations'] },
  { name: 'Volunteer', color: 'var(--role-volunteer)', icon: Users, items: ['See assigned shelters', 'View on-site inventory', 'Track your tasks'] },
  { name: 'Donor', color: 'var(--role-donor)', icon: HandHeart, items: ['Pledge supplies', 'Follow donation status', 'See totals by shelter'] },
];

export function RolesSection() {
  return (
    <section className="landing-section" id="roles">
      <SectionHeading
        eyebrow="Role-based access"
        title={
          <>
            Five roles. <span className="text-gradient">One workspace each.</span>
          </>
        }
        description="Each person lands on a dashboard for their job, and the API checks their role on every protected request."
      />
      <motion.div
        className="roles"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
      >
        {ROLE_CARDS.map((r) => (
          <RoleCard key={r.name} role={r} />
        ))}
      </motion.div>
    </section>
  );
}

function RoleCard({ role }) {
  const onMove = useSpotlight();
  const Icon = role.icon;
  return (
    <motion.article className="role-card spotlight" style={{ '--tone': role.color }} variants={reveal} onMouseMove={onMove}>
      <span className="role-card__icon" aria-hidden="true">
        <Icon />
      </span>
      <h3>{role.name}</h3>
      <ul>
        {role.items.map((it) => (
          <li key={it}>
            <CircleCheck aria-hidden="true" />
            {it}
          </li>
        ))}
      </ul>
    </motion.article>
  );
}
