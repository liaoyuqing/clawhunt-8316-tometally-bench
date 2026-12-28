import { useEffect, useRef, useState } from 'react';
import { faqs, features, plans, testimonials } from './data.js';
import BookSpineArt from './BookSpineArt.jsx';

const NAV_ITEMS = [
  { href: '#desk', label: 'The desk' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#questions', label: 'Questions' }
];

const EMPTY_FORM = { name: '', email: '', bookshop: '', doors: '' };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MONEY = new Intl.NumberFormat('en-US');

function BrandMark({ small = false }) {
  return (
    <svg
      className={small ? 'brand-mark brand-mark-small' : 'brand-mark'}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="5" width="7" height="22" rx="1.5" fill="currentColor" />
      <rect x="11" y="9" width="5" height="18" rx="1.2" fill="currentColor" opacity="0.72" />
      <path d="M19 7.4 25.1 5l5.2 2.4v19.2L25.1 29l-5.1-2.4V8.2Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M25.1 5v24" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
      <circle cx="22.4" cy="17" r="1.5" fill="currentColor" />
    </svg>
  );
}

function FeatureVisual({ id }) {
  if (id === 'stock') {
    return (
      <div className="mini-panel" aria-hidden="true">
        <div className="mini-head">
          <span>Stock ledger</span>
          <span className="mini-badge">Morning count</span>
        </div>
        <div className="stock-row">
          <span className="stock-title">The Salt Almanac</span>
          <span className="stock-count">12 on hand</span>
          <span className="stock-dot stock-ok" />
        </div>
        <div className="stock-row">
          <span className="stock-title">A Field of Small Rooms</span>
          <span className="stock-count">3 left</span>
          <span className="stock-dot stock-low" />
        </div>
        <div className="mini-rule" />
        <div className="stock-foot">
          <span>2 pre-orders waiting</span>
          <span>1 note to order</span>
        </div>
      </div>
    );
  }
  if (id === 'standing-orders') {
    return (
      <div className="mini-panel" aria-hidden="true">
        <div className="mini-head">
          <span>Standing orders</span>
          <span className="mini-badge mini-badge-vermilion">28 active</span>
        </div>
        <div className="parcel">
          <div className="parcel-avatar">MV</div>
          <div className="parcel-copy">
            <strong>Mara&apos;s monthly shelf</strong>
            <span>3 titles · ships Friday</span>
          </div>
          <span className="pill pill-ink">Packed</span>
        </div>
        <div className="parcel">
          <div className="parcel-avatar parcel-avatar-mustard">IP</div>
          <div className="parcel-copy">
            <strong>Ivo&apos;s poetry round</strong>
            <span>2 titles · paused until May</span>
          </div>
          <span className="pill pill-paper">Paused</span>
        </div>
      </div>
    );
  }
  return (
    <div className="mini-panel" aria-hidden="true">
      <div className="mini-head">
        <span>Thursday reading</span>
        <span className="mini-badge">Events</span>
      </div>
      <div className="event-block">
        <span className="event-date">18<small>APR</small></span>
        <div className="event-copy">
          <strong>Small Press Night</strong>
          <span>7:00 pm · 42 seats · 6 on the waitlist</span>
        </div>
      </div>
      <div className="waitlist">
        <span className="waitlist-dot" />
        <span>4 reminders go out tomorrow morning</span>
      </div>
    </div>
  );
}

function SectionIntro({ kicker, title, accent, children, light = false, titleId }) {
  return (
    <div className={light ? 'section-intro section-intro-light' : 'section-intro'}>
      <p className="kicker">{kicker}</p>
      <h2 id={titleId}>
        {title}
        {accent ? (
          <>
            <br />
            <em>{accent}</em>
          </>
        ) : null}
      </h2>
      {children}
    </div>
  );
}

export default function App() {
  const [billing, setBilling] = useState('monthly');
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [bookingResult, setBookingResult] = useState(null);

  const annual = billing === 'annual';
  const menuButtonRef = useRef(null);
  const firstMenuLinkRef = useRef(null);
  const openerRef = useRef(null);
  const dialogRef = useRef(null);
  const fieldRefs = useRef({});
  const wasBookingOpen = useRef(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    const focusTimer = window.setTimeout(() => firstMenuLinkRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!bookingOpen) {
      if (wasBookingOpen.current) {
        openerRef.current?.focus();
        wasBookingOpen.current = false;
      }
      return undefined;
    }
    wasBookingOpen.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 30);
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setBookingOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        dialogRef.current?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]'
        ) || []
      ).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [bookingOpen]);

  const openBooking = (event, explicitOpener) => {
    openerRef.current = explicitOpener || event?.currentTarget || document.activeElement;
    setForm(EMPTY_FORM);
    setErrors({});
    setBookingResult(null);
    setMenuOpen(false);
    setBookingOpen(true);
  };

  const closeBooking = () => setBookingOpen(false);

  const openMobileBooking = () => openBooking(null, menuButtonRef.current);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Add the name we should greet.';
    if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'Enter a valid email, like rowan@shop.example.';
    if (!form.bookshop.trim()) next.bookshop = 'Add your bookshop name.';
    if (!form.doors) next.doors = 'Choose how many doors you run.';
    return next;
  };

  const submitBooking = (event) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const firstField = ['name', 'email', 'bookshop', 'doors'].find((field) => next[field]);
      window.requestAnimationFrame(() => fieldRefs.current[firstField]?.focus());
      return;
    }
    setBookingResult({ ...form, email: form.email.trim(), name: form.name.trim(), bookshop: form.bookshop.trim() });
  };

  const firstName = bookingResult?.name?.split(/\s+/)[0] || 'bookseller';

  return (
    <div className="site" id="top">
      <a className="skip-link" href="#main-content">Skip to content</a>

      <header className="site-header" data-testid="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="TomeTally home" data-testid="brand-link">
            <BrandMark />
            <span className="brand-word">TomeTally</span>
          </a>

          <nav className="desktop-nav" aria-label="Primary" data-testid="desktop-nav">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="nav-link">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-ink btn-small header-cta"
              onClick={openBooking}
              aria-haspopup="dialog"
              data-testid="header-booking"
            >
              Book a walkthrough
            </button>
            <button
              type="button"
              ref={menuButtonRef}
              className={menuOpen ? 'menu-toggle menu-toggle-open' : 'menu-toggle'}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((current) => !current)}
              data-testid="menu-toggle"
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile" data-testid="mobile-menu">
            {NAV_ITEMS.map((item, index) => (
              <a
                key={item.href}
                ref={index === 0 ? firstMenuLinkRef : undefined}
                href={item.href}
                className="mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
                <span aria-hidden="true">↗</span>
              </a>
            ))}
            <button type="button" className="btn btn-ink btn-wide" onClick={openMobileBooking} data-testid="mobile-booking">
              Book a walkthrough
            </button>
            <p className="mobile-note">A 20-minute look at your shelves, no slide deck.</p>
          </nav>
        ) : null}
      </header>

      <main id="main-content">
        <section className="hero" data-testid="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow" data-testid="hero-eyebrow">Independent bookshops · 1–10 doors</p>
            <h1 id="hero-title" data-testid="hero-title">
              Every book,
              <br />
              <span className="hero-accent">accounted</span> for.
            </h1>
            <p className="lede" data-testid="hero-lede">
              TomeTally is the quiet operating system for independent bookshops — stock that stays honest,
              subscriptions that feel like a hand-written note, and events that fill the room.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-vermilion"
                onClick={openBooking}
                aria-haspopup="dialog"
                data-testid="hero-cta-primary"
              >
                Book a walkthrough
                <span aria-hidden="true">→</span>
              </button>
              <a className="btn btn-outline" href="#desk" data-testid="hero-cta-secondary">
                Explore the desk
                <span aria-hidden="true">↓</span>
              </a>
            </div>
            <ul className="hero-points" aria-label="Trial notes">
              <li>21 days, no card</li>
              <li>Import in an afternoon</li>
              <li>Export any time</li>
            </ul>
          </div>

          <div className="hero-panel" data-testid="hero-panel">
            <div className="hero-panel-inner">
              <BookSpineArt />
              <div className="ledger-card" aria-hidden="true">
                <div className="ledger-head">
                  <span>Today at the shop</span>
                  <span className="ledger-tag">Demo</span>
                </div>
                <dl className="ledger-list">
                  <div>
                    <dt>Holds ready</dt>
                    <dd>14</dd>
                  </div>
                  <div>
                    <dt>Low on stock</dt>
                    <dd>03</dd>
                  </div>
                  <div>
                    <dt>Standing orders</dt>
                    <dd>28</dd>
                  </div>
                </dl>
              </div>
            </div>
            <div className="hero-caption">
              <span>Plate 01 — “The stockroom”</span>
              <span>original vector study</span>
            </div>
          </div>
        </section>

        <section className="promise-strip" aria-label="The TomeTally promise">
          <div>
            <span className="promise-index">01</span>
            <p>One quiet ledger for stock, holds and standing orders.</p>
          </div>
          <div>
            <span className="promise-index">02</span>
            <p>No setup fee. No new hardware. No per-title tax.</p>
          </div>
          <div>
            <span className="promise-index">03</span>
            <p>Your catalogue stays yours — take it with you any day.</p>
          </div>
        </section>

        <section className="section features" id="desk" data-testid="features" aria-labelledby="desk-title">
          <div className="section-grid">
            <SectionIntro kicker="The desk" title="Three jobs," accent="one calm surface." titleId="desk-title">
              <p className="section-lede">
                A bookshop is not a warehouse with a reading habit. TomeTally is built around the small
                decisions that make a shop feel like itself.
              </p>
            </SectionIntro>
            <p className="section-aside">
              Made for the counter, the back room and the last ten minutes before closing.
              <span aria-hidden="true"> ✳</span>
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature, index) => (
              <article className="feature-card" key={feature.id}>
                <div className="feature-top">
                  <span className="feature-number">0{index + 1}</span>
                  <span className="feature-rule" />
                  <span className="feature-tag">{index === 0 ? 'Stock' : index === 1 ? 'Standing orders' : 'Events'}</span>
                </div>
                <h3>{feature.label}</h3>
                <p>{feature.summary}</p>
                <FeatureVisual id={feature.id} />
              </article>
            ))}
          </div>
        </section>

        <section className="stories" id="stories" data-testid="testimonials" aria-labelledby="stories-title">
          <div className="stories-inner">
            <div className="stories-head">
              <SectionIntro kicker="From the counter" title="Composite stories," accent="written for this demo." light titleId="stories-title">
                <p className="section-lede">
                  Three invented booksellers, each with a different kind of busy. Their shops and
                  words are synthetic; the small rituals are the point.
                </p>
              </SectionIntro>
              <span className="stamp" aria-hidden="true">Synthetic<br />voices</span>
            </div>

            <div className="story-grid">
              {testimonials.map((story, index) => (
                <figure className="story-card" key={story.shop}>
                  <span className="quote-mark" aria-hidden="true">“</span>
                  <blockquote>{story.quote}</blockquote>
                  <figcaption>
                    <span className="story-avatar" aria-hidden="true">{story.name.split(' ').map((part) => part[0]).join('')}</span>
                    <span>
                      <strong>{story.name}</strong>
                      <span>{story.role}, {story.shop}</span>
                    </span>
                    <span className="story-number" aria-hidden="true">0{index + 1}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="story-fine">Composite characters and shop names. No real customers were surveyed or quoted.</p>
          </div>
        </section>

        <section className="section pricing" id="pricing" data-testid="pricing" aria-labelledby="pricing-title">
          <div className="pricing-head">
            <SectionIntro kicker="Pricing" title="Pay for the desk," accent="not per title." titleId="pricing-title">
              <p className="section-lede">
                Every plan starts with a 21-day trial. Pick a shelf size; change it whenever the shop does.
              </p>
            </SectionIntro>

            <div className="billing-wrap">
              <div className="billing-toggle" role="group" aria-label="Billing period" data-testid="billing-toggle">
                <button
                  type="button"
                  className={!annual ? 'billing-option billing-option-active' : 'billing-option'}
                  aria-pressed={!annual}
                  onClick={() => setBilling('monthly')}
                  data-testid="billing-monthly"
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={annual ? 'billing-option billing-option-active' : 'billing-option'}
                  aria-pressed={annual}
                  onClick={() => setBilling('annual')}
                  data-testid="billing-annual"
                >
                  Annual <span>save up to 21%</span>
                </button>
              </div>
              <p className="billing-note">Annual prices are shown per month and billed once a year.</p>
            </div>
          </div>

          <div className="plan-grid">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className={plan.featured ? 'plan-card plan-card-featured' : 'plan-card'}
                data-testid={'plan-' + plan.id}
              >
                {plan.featured ? <p className="plan-ribbon">{plan.ribbon}</p> : null}
                <div className="plan-name-row">
                  <h3>{plan.name}</h3>
                  <span className="plan-index">0{plans.findIndex((item) => item.id === plan.id) + 1}</span>
                </div>
                <p className="plan-audience">{plan.audience}</p>
                <div className="plan-price-row">
                  <span className="plan-price" data-testid={'plan-' + plan.id + '-price'}>
                    ${annual ? plan.annual : plan.monthly}
                  </span>
                  <span className="plan-period">/ month</span>
                </div>
                <p className="plan-note" data-testid={'plan-' + plan.id + '-note'}>
                  {annual ? 'Billed $' + MONEY.format(plan.annualTotal) + ' yearly' : 'Billed month to month'}
                </p>
                <div className="plan-divider" />
                <ul className="plan-features">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span aria-hidden="true">✳</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={plan.featured ? 'btn btn-mustard btn-wide' : 'btn btn-outline btn-wide'}
                  onClick={openBooking}
                  aria-haspopup="dialog"
                  data-testid={'plan-' + plan.id + '-cta'}
                >
                  Choose {plan.name}
                </button>
              </article>
            ))}
          </div>
          <p className="pricing-fine">
            Illustrative pricing for a fictional product, in US dollars. No payment is collected on this page.
          </p>
        </section>

        <section className="section faq-section" id="questions" data-testid="faq" aria-labelledby="faq-title">
          <div className="faq-layout">
            <div className="faq-aside">
              <SectionIntro kicker="Questions" title="Before you" accent="rearrange the shelves." titleId="faq-title">
                <p className="section-lede">
                  A few honest answers about moving in, moving on and what this demo does not do.
                </p>
              </SectionIntro>
              <a className="text-link" href="#pricing">See the plans again <span aria-hidden="true">→</span></a>
            </div>

            <div className="faq-list">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <div className={isOpen ? 'faq-item faq-item-open' : 'faq-item'} key={faq.q}>
                    <h3>
                      <button
                        type="button"
                        id={'faq-button-' + index}
                        className="faq-question"
                        aria-expanded={isOpen}
                        aria-controls={'faq-panel-' + index}
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                        data-testid={'faq-question-' + index}
                      >
                        <span>{faq.q}</span>
                        <span className="faq-mark" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                      </button>
                    </h3>
                    <div
                      id={'faq-panel-' + index}
                      className="faq-panel"
                      role="region"
                      aria-labelledby={'faq-button-' + index}
                      hidden={!isOpen}
                      data-testid={'faq-panel-' + index}
                    >
                      <p>{faq.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="closing" id="start" data-testid="closing-cta" aria-labelledby="closing-title">
          <div className="closing-copy">
            <p className="kicker">A quieter Monday</p>
            <h2 id="closing-title">
              Bring your ledger
              <br />
              into the <em>light.</em>
            </h2>
            <p>
              Twenty minutes, your shelves, no slide deck. We will show you the desk with a handful of
              titles from your own shop.
            </p>
            <button
              type="button"
              className="btn btn-ink btn-large"
              onClick={openBooking}
              aria-haspopup="dialog"
              data-testid="closing-cta"
            >
              Book a walkthrough
              <span aria-hidden="true">→</span>
            </button>
            <p className="closing-fine">21 days, no card. A real answer, even if it is “not yet”.</p>
          </div>
          <div className="closing-art" aria-hidden="true">
            <svg viewBox="0 0 340 320" focusable="false">
              <circle cx="244" cy="92" r="102" fill="#16352B" />
              <path d="M248 46c-40 20-60 62-54 108" fill="none" stroke="#F3EBDD" strokeWidth="3" strokeLinecap="round" />
              <path d="M248 46c28 30 38 70 28 108" fill="none" stroke="#F3EBDD" strokeWidth="3" strokeLinecap="round" />
              <path d="M248 46v108" fill="none" stroke="#F3EBDD" strokeWidth="3" strokeLinecap="round" />
              <path d="M194 154h108" fill="none" stroke="#F3EBDD" strokeWidth="3" strokeLinecap="round" />
              <rect x="60" y="198" width="56" height="112" rx="5" fill="#B83A2B" />
              <rect x="122" y="172" width="42" height="138" rx="5" fill="#16352B" />
              <rect x="170" y="210" width="54" height="100" rx="5" fill="#FBF7EE" stroke="#16352B" strokeWidth="2" />
              <rect x="230" y="180" width="38" height="130" rx="5" fill="#16352B" />
              <rect x="274" y="224" width="30" height="86" rx="5" fill="#B83A2B" />
              <path d="M42 313h280" stroke="#16352B" strokeWidth="8" strokeLinecap="round" />
              <path d="M76 220h24M136 194h16M184 234h22M242 204h14M284 246h10" stroke="#F3EBDD" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="closing-scribble" aria-hidden="true">one book at a time</span>
        </section>
      </main>

      <footer className="site-footer" data-testid="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <BrandMark small />
            <div>
              <strong>TomeTally</strong>
              <p>The quiet operating system for independent bookshops.</p>
            </div>
          </div>
          <nav className="footer-nav" aria-label="Footer">
            <a href="#desk" className="footer-link">The desk</a>
            <a href="#pricing" className="footer-link">Pricing</a>
            <a href="#questions" className="footer-link">Questions</a>
          </nav>
          <p className="footer-fine">
            TomeTally is a fictional product built as an original reference for a Visual Coding benchmark.
            Every shop, person, quote and figure is synthetic. This static demo has no payment, email,
            account or analytics service connected.
          </p>
        </div>
        <div className="footer-base">
          <span>© 2026 TomeTally — fictional demo</span>
          <span>Made from paper, ink and a little stubbornness.</span>
        </div>
      </footer>

      {bookingOpen ? (
        <div className="modal-layer">
          <div
            className="modal-scrim"
            data-testid="booking-scrim"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeBooking();
            }}
          />
          <div
            className="booking-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
            ref={dialogRef}
            tabIndex={-1}
            data-testid="booking-dialog"
          >
            <button
              type="button"
              className="modal-close"
              onClick={closeBooking}
              aria-label="Close booking dialog"
              data-testid="booking-close"
            >
              <span aria-hidden="true">×</span>
            </button>

            {bookingResult ? (
              <div className="booking-success" data-testid="booking-success" role="status">
                <span className="success-mark" aria-hidden="true">✓</span>
                <p className="kicker">Request received</p>
                <h2 id="booking-title">You&apos;re on the list, {firstName}.</h2>
                <p>
                  We&apos;ll write to <strong>{bookingResult.email}</strong> about a 20-minute walkthrough
                  for <strong>{bookingResult.bookshop}</strong>.
                </p>
                <dl className="success-summary">
                  <div>
                    <dt>Doors</dt>
                    <dd>{bookingResult.doors}</dd>
                  </div>
                  <div>
                    <dt>Next step</dt>
                    <dd>A dispatch from the desk</dd>
                  </div>
                </dl>
                <p className="form-note">
                  This is a front-end demonstration. Nothing was sent, stored or scheduled.
                </p>
                <button type="button" className="btn btn-outline btn-wide" onClick={closeBooking} data-testid="booking-success-close">
                  Back to the shop
                </button>
              </div>
            ) : (
              <>
                <div className="booking-head">
                  <p className="kicker">A look at your shelves</p>
                  <h2 id="booking-title">Book a walkthrough.</h2>
                  <p>Bring a shelf you are worried about. We will bring the desk.</p>
                </div>
                <form className="booking-form" onSubmit={submitBooking} noValidate data-testid="booking-form">
                  <div className="form-grid">
                    <label className="field">
                      <span>Your name</span>
                      <input
                        ref={(element) => { fieldRefs.current.name = element; }}
                        id="booking-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={form.name}
                        onChange={(event) => updateField('name', event.target.value)}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'booking-name-error' : undefined}
                        data-testid="booking-name"
                      />
                      {errors.name ? <span className="field-error" id="booking-name-error" role="alert">{errors.name}</span> : null}
                    </label>
                    <label className="field">
                      <span>Email</span>
                      <input
                        ref={(element) => { fieldRefs.current.email = element; }}
                        id="booking-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(event) => updateField('email', event.target.value)}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'booking-email-error' : undefined}
                        data-testid="booking-email"
                      />
                      {errors.email ? <span className="field-error" id="booking-email-error" role="alert">{errors.email}</span> : null}
                    </label>
                    <label className="field field-wide">
                      <span>Bookshop</span>
                      <input
                        ref={(element) => { fieldRefs.current.bookshop = element; }}
                        id="booking-bookshop"
                        name="bookshop"
                        type="text"
                        autoComplete="organization"
                        value={form.bookshop}
                        onChange={(event) => updateField('bookshop', event.target.value)}
                        aria-invalid={Boolean(errors.bookshop)}
                        aria-describedby={errors.bookshop ? 'booking-bookshop-error' : undefined}
                        data-testid="booking-bookshop"
                      />
                      {errors.bookshop ? <span className="field-error" id="booking-bookshop-error" role="alert">{errors.bookshop}</span> : null}
                    </label>
                    <label className="field">
                      <span>Doors you run</span>
                      <select
                        ref={(element) => { fieldRefs.current.doors = element; }}
                        id="booking-doors"
                        name="doors"
                        value={form.doors}
                        onChange={(event) => updateField('doors', event.target.value)}
                        aria-invalid={Boolean(errors.doors)}
                        aria-describedby={errors.doors ? 'booking-doors-error' : undefined}
                        data-testid="booking-doors"
                      >
                        <option value="">Choose one</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                          <option key={number} value={String(number)}>
                            {number} {number === 1 ? 'door' : 'doors'}
                          </option>
                        ))}
                      </select>
                      {errors.doors ? <span className="field-error" id="booking-doors-error" role="alert">{errors.doors}</span> : null}
                    </label>
                  </div>
                  <button type="submit" className="btn btn-vermilion btn-wide" data-testid="booking-submit">
                    Request a walkthrough
                    <span aria-hidden="true">→</span>
                  </button>
                  <p className="form-note">
                    Prototype only: nothing is sent or stored. We will never ask for a card here.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
