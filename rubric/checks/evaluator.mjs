#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openFreshPage } from './serve_dist.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKET_ROOT = path.resolve(HERE, '../..');
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const RULE_ORDER = ['V1', 'V2', 'V3', 'V4', 'F1', 'F2', 'F3', 'F4', 'F5', 'Q1', 'Q2', 'Q3'];

function parseArgs(argv) {
  const out = { dist: '', out: '', screenshots: '', label: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dist') out.dist = argv[++i] || '';
    else if (arg === '--out') out.out = argv[++i] || '';
    else if (arg === '--screenshots') out.screenshots = argv[++i] || '';
    else if (arg === '--label') out.label = argv[++i] || '';
    else {
      console.error('Unknown argument: ' + arg);
      process.exit(2);
    }
  }
  if (!out.dist || !out.out) {
    console.error('Usage: node evaluator.mjs --dist <built-dist> --out <report.json> [--screenshots <dir>] [--label <name>]');
    process.exit(2);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const distDir = path.resolve(args.dist);
const outFile = path.resolve(args.out);
const shotsDir = args.screenshots ? path.resolve(args.screenshots) : '';

const pricingInput = JSON.parse(await fs.readFile(path.join(PACKET_ROOT, 'task/input/pricing.json'), 'utf8'));
const brandTokens = JSON.parse(await fs.readFile(path.join(PACKET_ROOT, 'task/input/brand-tokens.json'), 'utf8'));

const results = new Map();
const screenshots = [];
const shotDescriptions = {
  'desktop-1440-hero.png': '1440x900 first screen: headline, both calls to action and the complete product panel.',
  'desktop-1440-full.png': '1440-wide full-page capture of the complete marketing page.',
  'desktop-1440-features.png': '1440x900 view centred on the three desk feature cards.',
  'desktop-1440-pricing-monthly.png': '1440x900 pricing section in its initial monthly state.',
  'desktop-1440-pricing-annual.png': '1440x900 pricing section after switching to annual billing.',
  'desktop-1440-faq-open.png': '1440x900 FAQ with the first answer opened by keyboard.',
  'desktop-1440-booking-invalid.png': '1440x900 booking dialog after submitting an invalid email; inline error and focus visible.',
  'desktop-1440-booking-success.png': '1440x900 booking dialog in its in-dialog success state.',
  'mobile-390-hero.png': '390x844 first screen: single-column headline, stacked calls to action and start of the illustration.',
  'mobile-390-full.png': '390-wide full-page capture of the complete reflowed page.',
  'mobile-390-menu-open.png': '390x844 navigation menu opened from the round menu button.',
  'mobile-390-booking.png': '390x844 booking dialog with scrim and all fields visible in the viewport.',
  'mobile-390-pricing.png': '390x844 pricing section: billing toggle and stacked plan cards.'
};

function rel(file) {
  if (!file) return null;
  return path.relative(PACKET_ROOT, file).split(path.sep).join('/');
}

function record(id, category, title, condition, yes, observed, metrics, evidence = []) {
  results.set(id, {
    id,
    category,
    title,
    condition,
    yes: Boolean(yes),
    observed,
    metrics,
    evidence: evidence.filter(Boolean)
  });
}

async function snap(page, name, fullPage = false) {
  if (!shotsDir) return null;
  const file = path.join(shotsDir, name);
  await page.screenshot({ path: file, fullPage });
  screenshots.push({ name, description: shotDescriptions[name] || '', file: rel(file) });
  return rel(file);
}

function fmt(n, digits = 1) {
  return Number.isFinite(n) ? Number(n.toFixed(digits)) : null;
}

async function viewportRect(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left };
  }, selector);
}

function inViewport(rect, viewport, margin = 0.5) {
  if (!rect) return false;
  return rect.width > 0 && rect.height > 0 && rect.left >= -margin && rect.top >= -margin && rect.right <= viewport.width + margin && rect.bottom <= viewport.height + margin;
}

async function scrollToSection(page, selector, offset = 94) {
  await page.evaluate(({ sel, off }) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - off;
    window.scrollTo(0, Math.max(0, y));
  }, { sel: selector, off: offset });
  await page.waitForTimeout(280);
}

async function pricingSnapshot(page) {
  return page.evaluate(() => {
    const text = (selector) => {
      const el = document.querySelector(selector);
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    };
    const ids = ['starter', 'studio', 'shopfront'];
    const plans = {};
    for (const id of ids) {
      const card = document.querySelector('[data-testid="plan-' + id + '"]');
      plans[id] = {
        price: text('[data-testid="plan-' + id + '-price"]'),
        note: text('[data-testid="plan-' + id + '-note"]'),
        name: card ? card.querySelector('h3')?.textContent.replace(/\s+/g, ' ').trim() || null : null,
        cardText: card ? card.textContent.replace(/\s+/g, ' ').trim() : null
      };
    }
    return {
      monthlyPressed: document.querySelector('[data-testid="billing-monthly"]')?.getAttribute('aria-pressed') ?? null,
      annualPressed: document.querySelector('[data-testid="billing-annual"]')?.getAttribute('aria-pressed') ?? null,
      plans
    };
  });
}

const browserChannel = process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : '');
const browser = await chromium.launch({ channel: browserChannel || undefined, headless: true });
const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' });
const browserVersion = await browser.version();
const generatedAt = new Date().toISOString();

try {
  /* ---------------- Visual: hero composition and art direction ---------------- */
  {
    const { page } = await openFreshPage(context, distDir, DESKTOP);
    try {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(120);
      const hero = await page.evaluate(() => {
        const get = (selector) => document.querySelector(selector);
        const rect = (selector) => {
          const el = get(selector);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left };
        };
        const txt = (selector) => (get(selector)?.textContent || '').replace(/\s+/g, ' ').trim();
        return {
          viewport: { width: innerWidth, height: innerHeight },
          scrollY,
          title: txt('[data-testid="hero-title"]'),
          titleRect: rect('[data-testid="hero-title"]'),
          titleFontSize: parseFloat(getComputedStyle(get('[data-testid="hero-title"]')).fontSize),
          primaryText: txt('[data-testid="hero-cta-primary"]'),
          primaryRect: rect('[data-testid="hero-cta-primary"]'),
          secondaryText: txt('[data-testid="hero-cta-secondary"]'),
          secondaryRect: rect('[data-testid="hero-cta-secondary"]'),
          panelRect: rect('[data-testid="hero-panel"]')
        };
      });
      const v1ok = inViewport(hero.titleRect, DESKTOP)
        && inViewport(hero.primaryRect, DESKTOP)
        && inViewport(hero.secondaryRect, DESKTOP)
        && inViewport(hero.panelRect, DESKTOP)
        && hero.title.includes('Every book') && hero.title.includes('accounted')
        && hero.primaryRect.width >= 44 && hero.primaryRect.height >= 44
        && hero.secondaryRect.width >= 44 && hero.secondaryRect.height >= 44
        && hero.panelRect.width >= 360 && hero.panelRect.height >= 360
        && hero.scrollY === 0;
      const ev1 = [await snap(page, 'desktop-1440-hero.png'), await snap(page, 'desktop-1440-full.png', true)];
      record(
        'V1', 'visual',
        'Desktop hero composition',
        'At 1440x900 with the page at the top: headline, both calls to action and the complete product panel are visible inside the first viewport; the panel is at least 360x360 and both controls are at least 44px high.',
        v1ok,
        'title=' + (hero.titleRect ? 'yes' : 'missing') + ', primary=' + (inViewport(hero.primaryRect, DESKTOP) ? 'yes' : 'no') + ', secondary=' + (inViewport(hero.secondaryRect, DESKTOP) ? 'yes' : 'no') + ', panel=' + (inViewport(hero.panelRect, DESKTOP) ? 'yes' : 'no') + ', scrollY=' + hero.scrollY,
        hero,
        ev1
      );

      await scrollToSection(page, '#desk', 84);
      await snap(page, 'desktop-1440-features.png');

      const expectedColors = {
        paper: brandTokens.palette.paper.toLowerCase(),
        ink: brandTokens.palette.ink.toLowerCase(),
        vermilion: brandTokens.palette.vermilion.toLowerCase(),
        mustard: brandTokens.palette.mustard.toLowerCase(),
        paperRaised: brandTokens.palette.paperRaised.toLowerCase(),
        inkSoft: brandTokens.palette.inkSoft.toLowerCase(),
        rule: brandTokens.palette.rule.toLowerCase(),
        storyInk: brandTokens.palette.ink.toLowerCase(),
        closingMustard: brandTokens.palette.mustard.toLowerCase()
      };
      const art = await page.evaluate((expectedTokens) => {
        const canon = (value) => {
          const s = String(value || '').trim().toLowerCase();
          if (!s) return '';
          if (s.startsWith('#')) {
            let h = s.slice(1);
            if (h.length === 3) h = h.split('').map((c) => c + c).join('');
            return '#' + h;
          }
          const probe = document.createElement('span');
          probe.style.color = s;
          probe.style.position = 'absolute';
          probe.style.visibility = 'hidden';
          document.body.appendChild(probe);
          const rgb = getComputedStyle(probe).color;
          probe.remove();
          const parts = rgb.match(/\d+(?:\.\d+)?/g) || [];
          if (parts.length < 3) return s;
          return '#' + parts.slice(0, 3).map((n) => Math.round(Number(n)).toString(16).padStart(2, '0')).join('');
        };
        const q = (selector) => document.querySelector(selector);
        const h1 = q('[data-testid="hero-title"]');
        const lede = q('[data-testid="hero-lede"]');
        const svg = q('svg[data-book-spine-art="true"]');
        const r = svg?.getBoundingClientRect();
        const bodyStyle = getComputedStyle(document.body);
        const h1Style = getComputedStyle(h1);
        const ledeStyle = getComputedStyle(lede);
        const accent = q('.hero-accent');
        const eyebrow = q('[data-testid="hero-eyebrow"]');
        const planCard = q('[data-testid="plan-starter"]');
        const featureCard = q('.feature-card');
        const stories = q('[data-testid="testimonials"]');
        const closing = q('[data-testid="closing-cta"]');
        return {
          rendered: {
            paper: canon(bodyStyle.backgroundColor),
            ink: canon(h1Style.color),
            vermilion: canon(accent ? getComputedStyle(accent).color : ''),
            mustard: canon(eyebrow ? getComputedStyle(eyebrow).backgroundColor : ''),
            paperRaised: canon(planCard ? getComputedStyle(planCard).backgroundColor : ''),
            inkSoft: canon(ledeStyle.color),
            rule: canon(featureCard ? getComputedStyle(featureCard).borderTopColor : ''),
            storyInk: canon(stories ? getComputedStyle(stories).backgroundColor : ''),
            closingMustard: canon(closing ? getComputedStyle(closing).backgroundColor : '')
          },
          expected: expectedTokens,
          h1Font: h1Style.fontFamily,
          bodyFont: bodyStyle.fontFamily,
          h1Size: parseFloat(h1Style.fontSize),
          bodySize: parseFloat(bodyStyle.fontSize),
          ledeSize: parseFloat(ledeStyle.fontSize),
          art: {
            exists: Boolean(svg),
            visible: Boolean(svg && svg.getClientRects().length && r.width > 0 && r.height > 0),
            width: r ? r.width : 0,
            height: r ? r.height : 0,
            spines: svg ? svg.querySelectorAll('[data-spine]').length : 0
          }
        };
      }, expectedColors);

      const paletteOk = Object.entries(art.expected).every(([key, value]) => art.rendered[key] === value);
      const h1Serif = /(^|[\s,])serif\s*$/i.test(art.h1Font) || /(georgia|palatino|iowan|book antiqua)/i.test(art.h1Font);
      const bodySans = /sans-serif/i.test(art.bodyFont) && !/(georgia|palatino|iowan|book antiqua|times new roman)/i.test(art.bodyFont);
      const typeOk = h1Serif && bodySans
        && art.h1Size >= 56 && art.ledeSize >= 16 && art.h1Size >= art.bodySize * 2.5;
      const artOk = art.art.exists && art.art.visible && art.art.width >= 300 && art.art.height >= 300 && art.art.spines >= 9;
      record(
        'V2', 'visual',
        'Consistent and original art direction',
        'Rendered body paper, headline ink, italic accent vermilion, eyebrow mustard, raised plan card, soft ink, feature rule, story band ink and closing panel mustard match the supplied palette; the headline uses a serif family at 56px or more with body sans-serif at least 16px; a visible original book-themed illustration at least 300x300 with at least nine distinguishable spine marks appears in the hero.',
        paletteOk && typeOk && artOk,
        'palette=' + (paletteOk ? 'match' : 'mismatch') + ', type=' + (typeOk ? 'match' : 'mismatch') + ', art=' + art.art.width.toFixed(0) + 'x' + art.art.height.toFixed(0) + '/' + art.art.spines + ' spines',
        art,
        [rel(path.join(shotsDir, 'desktop-1440-features.png'))]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Functional: nav + mobile menu ---------------- */
  {
    const desktop = await openFreshPage(context, distDir, DESKTOP);
    const mobile = await openFreshPage(context, distDir, MOBILE);
    try {
      const d = desktop.page;
      const clickTarget = async (page, selector, hash) => {
        await page.locator(selector).click();
        let ok = false;
        try {
          await page.waitForFunction((h) => {
            const r = document.querySelector(h)?.getBoundingClientRect();
            return location.hash === h && r && r.top >= -4 && r.top < innerHeight * 0.55;
          }, hash, { timeout: 3000 });
          ok = true;
        } catch { ok = false; }
        const state = await page.evaluate((h) => {
          const r = document.querySelector(h)?.getBoundingClientRect();
          return { hash: location.hash, targetTop: r ? r.top : null };
        }, hash);
        return { ok, state };
      };

      const deskNav = await clickTarget(d, '[data-testid="desktop-nav"] a[href="#desk"]', '#desk');
      const questionsNav = await clickTarget(d, '[data-testid="desktop-nav"] a[href="#questions"]', '#questions');
      await d.evaluate(() => window.scrollTo(0, 0));
      const desktopNav = await clickTarget(d, '[data-testid="desktop-nav"] a[href="#pricing"]', '#pricing');
      await d.evaluate(() => window.scrollTo(0, 0));
      const desktopNavOk = desktopNav.ok;

      const checkViewport = async (width) => {
        const { page } = await openFreshPage(context, distDir, { width, height: 900 });
        const state = await page.evaluate(() => {
          const toggle = document.querySelector('[data-testid="menu-toggle"]');
          const nav = document.querySelector('[data-testid="desktop-nav"]');
          return {
            toggleVisible: Boolean(toggle && toggle.getClientRects().length),
            navVisible: Boolean(nav && nav.getClientRects().length)
          };
        });
        await page.close();
        return state;
      };
      const at859 = await checkViewport(859);
      const at860 = await checkViewport(860);
      const breakpointOk = at859.toggleVisible && !at859.navVisible && !at860.toggleVisible && at860.navVisible;

      const m = mobile.page;
      await m.locator('[data-testid="menu-toggle"]').click();
      await m.waitForSelector('[data-testid="mobile-menu"]');
      await m.waitForTimeout(120);
      const opened = await m.evaluate(() => ({
        expanded: document.querySelector('[data-testid="menu-toggle"]')?.getAttribute('aria-expanded'),
        visible: Boolean(document.querySelector('[data-testid="mobile-menu"]')?.getClientRects().length)
      }));
      await m.keyboard.press('Escape');
      await m.waitForFunction(() => document.querySelector('[data-testid="menu-toggle"]')?.getAttribute('aria-expanded') === 'false', null, { timeout: 2000 }).catch(() => {});
      await m.waitForTimeout(100);
      const closed = await m.evaluate(() => ({
        expanded: document.querySelector('[data-testid="menu-toggle"]')?.getAttribute('aria-expanded'),
        visible: Boolean(document.querySelector('[data-testid="mobile-menu"]')?.getClientRects().length),
        focusOnToggle: document.activeElement === document.querySelector('[data-testid="menu-toggle"]')
      }));

      await m.locator('[data-testid="menu-toggle"]').click();
      await m.waitForSelector('[data-testid="mobile-menu"]');
      await m.waitForTimeout(100);
      await m.locator('[data-testid="mobile-menu"] a', { hasText: 'Pricing' }).first().click();
      let mobileNavOk = false;
      try {
        await m.waitForFunction(() => {
          const el = document.querySelector('#pricing');
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return location.hash === '#pricing' && r.top >= -4 && r.top < innerHeight * 0.55;
        }, null, { timeout: 4000 });
        mobileNavOk = true;
      } catch { mobileNavOk = false; }
      const mobileNav = await m.evaluate(() => {
        const r = document.querySelector('#pricing')?.getBoundingClientRect();
        return {
          hash: location.hash,
          targetTop: r ? r.top : null,
          menuVisible: Boolean(document.querySelector('[data-testid="mobile-menu"]')?.getClientRects().length),
          expanded: document.querySelector('[data-testid="menu-toggle"]')?.getAttribute('aria-expanded')
        };
      });

      const yes = desktopNavOk && deskNav.ok && questionsNav.ok && desktopNav.state.hash === '#pricing'
        && breakpointOk
        && opened.expanded === 'true' && opened.visible
        && closed.expanded === 'false' && !closed.visible && closed.focusOnToggle
        && mobileNavOk && mobileNav.hash === '#pricing' && !mobileNav.menuVisible && mobileNav.expanded === 'false';
      record(
        'F1', 'functional',
        'In-page navigation, breakpoint and mobile menu escape',
        'Desktop nav reaches the desk, pricing and questions sections; under 860px the menu opens, Escape closes it and returns focus to the toggle; choosing a menu link closes the menu while navigating; 859px collapses while 860px shows the desktop nav.',
        yes,
        'desktopPricing=' + (desktopNavOk ? 'navigated' : 'no-navigation') + ', desk=' + (deskNav.ok ? 'ok' : 'no') + ', questions=' + (questionsNav.ok ? 'ok' : 'no') + ', breakpoint=' + (breakpointOk ? 'ok' : 'bad') + ', mobile-open=' + opened.expanded + ', escape=' + closed.expanded + '/focus=' + closed.focusOnToggle + ', mobile-link=' + (mobileNavOk ? 'navigated' : 'no-navigation'),
        { desktopNav, deskNav, questionsNav, at859, at860, opened, closed, mobileNav },
        []
      );
    } finally {
      await desktop.page.close();
      await mobile.page.close();
    }
  }

  /* ---------------- Functional + quantitative: pricing ---------------- */
  {
    const { page } = await openFreshPage(context, distDir, DESKTOP);
    try {
      await scrollToSection(page, '#pricing', 84);
      const monthly = await pricingSnapshot(page);
      const evMonthly = await snap(page, 'desktop-1440-pricing-monthly.png');
      await page.locator('[data-testid="billing-annual"]').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="plan-starter-price"]')?.textContent.trim() === '$15', null, { timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(80);
      const annual = await pricingSnapshot(page);
      const evAnnual = await snap(page, 'desktop-1440-pricing-annual.png');
      await page.locator('[data-testid="billing-monthly"]').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="plan-starter-price"]')?.textContent.trim() === '$19', null, { timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(80);
      const backMonthly = await pricingSnapshot(page);

      const normPrice = (s) => (s || '').replace(/\s+/g, '');
      const expects = pricingInput.plans.map((plan) => ({
        id: plan.id,
        monthly: '$' + plan.monthly,
        annual: '$' + plan.annual,
        total: '$' + new Intl.NumberFormat('en-US').format(plan.annualTotal)
      }));
      const monthlyOk = expects.every((e) => normPrice(monthly.plans[e.id]?.price) === e.monthly && /month/i.test(monthly.plans[e.id]?.note || ''));
      const annualOk = expects.every((e) => normPrice(annual.plans[e.id]?.price) === e.annual && /year/i.test(annual.plans[e.id]?.note || '') && (annual.plans[e.id]?.note || '').includes(e.total));
      const backOk = expects.every((e) => normPrice(backMonthly.plans[e.id]?.price) === e.monthly);
      const pressedOk = monthly.monthlyPressed === 'true' && monthly.annualPressed === 'false'
        && annual.monthlyPressed === 'false' && annual.annualPressed === 'true'
        && backMonthly.monthlyPressed === 'true' && backMonthly.annualPressed === 'false';
      const f2ok = monthlyOk && annualOk && backOk && pressedOk;
      record(
        'F2', 'functional',
        'Billing-period toggle',
        'Monthly is the initial pressed state. Choosing Annual changes all three plan prices and their billing notes, flips aria-pressed, and choosing Monthly restores the original prices and states.',
        f2ok,
        'monthly=' + (monthlyOk ? 'ok' : 'bad') + ', annual=' + (annualOk ? 'ok' : 'bad') + ', restored=' + (backOk ? 'ok' : 'bad') + ', pressed=' + (pressedOk ? 'ok' : 'bad'),
        { monthly, annual, backMonthly, expected: expects },
        [evMonthly, evAnnual]
      );

      const inputSelfConsistent = pricingInput.plans.every((plan) => plan.annualTotal === plan.annual * 12 && plan.monthly > plan.annual && plan.annual > 0);
      const q1Ok = inputSelfConsistent && monthlyOk && annualOk;
      const q1obs = expects.map((e) => e.id + ': ' + e.monthly + '/' + e.annual + '/' + e.total).join('; ');
      record(
        'Q1', 'quantitative',
        'Price values and annual arithmetic',
        'All displayed plan prices equal the supplied pricing data in both states, and every annual plan total equals its annual monthly-equivalent multiplied by twelve and is shown in the card.',
        q1Ok,
        'monthly=' + expects.map((e) => e.monthly).join('/') + ', annual=' + expects.map((e) => e.annual).join('/') + ', totals=' + expects.map((e) => e.total).join('/') + ', input_consistent=' + inputSelfConsistent,
        { expected: expects, monthly: monthly.plans, annual: annual.plans, inputSelfConsistent, summary: q1obs },
        [evMonthly, evAnnual]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Functional: FAQ keyboard ---------------- */
  {
    const { page } = await openFreshPage(context, distDir, DESKTOP);
    try {
      await scrollToSection(page, '#questions', 84);
      const initial = await page.evaluate(() => {
        const all = [...document.querySelectorAll('[data-testid^="faq-question-"]')];
        return {
          questionCount: all.length,
          allClosed: all.length > 0 && all.every((q) => q.getAttribute('aria-expanded') === 'false'),
          expanded: document.querySelector('[data-testid="faq-question-0"]')?.getAttribute('aria-expanded'),
          panelHidden: document.querySelector('[data-testid="faq-panel-0"]')?.hasAttribute('hidden'),
          panelRole: document.querySelector('[data-testid="faq-panel-0"]')?.getAttribute('role'),
          controls: document.querySelector('[data-testid="faq-question-0"]')?.getAttribute('aria-controls')
        };
      });
      const q0 = page.locator('[data-testid="faq-question-0"]');
      await q0.focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('[data-testid="faq-question-0"]')?.getAttribute('aria-expanded') === 'true', null, { timeout: 2000 });
      const firstOpen = await page.evaluate(() => {
        const q = document.querySelector('[data-testid="faq-question-0"]');
        const p = document.querySelector('[data-testid="faq-panel-0"]');
        return { expanded: q?.getAttribute('aria-expanded'), panelVisible: Boolean(p && p.getClientRects().length && !p.hasAttribute('hidden')), focusStays: document.activeElement === q, controlsMatch: q?.getAttribute('aria-controls') === p?.id };
      });
      const evFaq = await snap(page, 'desktop-1440-faq-open.png');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => document.querySelector('[data-testid="faq-question-0"]')?.getAttribute('aria-expanded') === 'false', null, { timeout: 2000 });
      const firstClosed = await page.evaluate(() => {
        const q = document.querySelector('[data-testid="faq-question-0"]');
        const p = document.querySelector('[data-testid="faq-panel-0"]');
        return { expanded: q?.getAttribute('aria-expanded'), panelHidden: p?.hasAttribute('hidden') || !p?.getClientRects().length, focusStays: document.activeElement === q };
      });
      const q1 = page.locator('[data-testid="faq-question-1"]');
      await q1.focus();
      await page.keyboard.press('Space');
      await page.waitForFunction(() => document.querySelector('[data-testid="faq-question-1"]')?.getAttribute('aria-expanded') === 'true', null, { timeout: 2000 });
      const secondOpen = await page.evaluate(() => {
        const q = document.querySelector('[data-testid="faq-question-1"]');
        const p = document.querySelector('[data-testid="faq-panel-1"]');
        return { expanded: q?.getAttribute('aria-expanded'), panelVisible: Boolean(p && p.getClientRects().length && !p.hasAttribute('hidden')), focusStays: document.activeElement === q, controlsMatch: q?.getAttribute('aria-controls') === p?.id };
      });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('[data-testid="faq-question-1"]')?.getAttribute('aria-expanded') === 'false', null, { timeout: 2000 });
      const secondClosed = await page.evaluate(() => {
        const q = document.querySelector('[data-testid="faq-question-1"]');
        const p = document.querySelector('[data-testid="faq-panel-1"]');
        return { expanded: q?.getAttribute('aria-expanded'), panelHidden: p?.hasAttribute('hidden') || !p?.getClientRects().length, focusStays: document.activeElement === q };
      });
      const yes = initial.questionCount === 5 && initial.allClosed && initial.expanded === 'false' && initial.panelHidden && initial.panelRole === 'region'
        && firstOpen.expanded === 'true' && firstOpen.panelVisible && firstOpen.focusStays && firstOpen.controlsMatch
        && firstClosed.expanded === 'false' && firstClosed.panelHidden && firstClosed.focusStays
        && secondOpen.expanded === 'true' && secondOpen.panelVisible && secondOpen.focusStays && secondOpen.controlsMatch
        && secondClosed.expanded === 'false' && secondClosed.panelHidden && secondClosed.focusStays;
      record(
        'F5', 'functional',
        'Keyboard-operable FAQ',
        'Each answer starts closed; Enter and Space toggle the aria-expanded state and matching panel while focus stays on the controlling button, and aria-controls matches the panel id.',
        yes,
        'questions=' + initial.questionCount + '/allClosed=' + initial.allClosed + ', question0 Enter=' + firstOpen.expanded + '/focus=' + firstOpen.focusStays + ', Space=' + firstClosed.expanded + '/focus=' + firstClosed.focusStays + ', question1 Space=' + secondOpen.expanded + '/focus=' + secondOpen.focusStays + ', Enter=' + secondClosed.expanded + '/focus=' + secondClosed.focusStays,
        { initial, firstOpen, firstClosed, secondOpen, secondClosed },
        [evFaq]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Functional: invalid booking ---------------- */
  {
    const { page } = await openFreshPage(context, distDir, DESKTOP);
    try {
      await page.locator('[data-testid="hero-cta-primary"]').click();
      await page.waitForSelector('[data-testid="booking-dialog"]');
      await page.waitForTimeout(100);
      await page.locator('[data-testid="booking-submit"]').click();
      await page.waitForTimeout(200);
      const emptyState = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const invalid = [...document.querySelectorAll('[data-testid="booking-form"] [aria-invalid="true"]')].map((el) => el.getAttribute('data-testid') || el.name || el.id);
        const active = document.activeElement;
        return {
          dialogVisible: Boolean(q('[data-testid="booking-dialog"]')?.getClientRects().length),
          formVisible: Boolean(q('[data-testid="booking-form"]')?.getClientRects().length),
          successVisible: Boolean(q('[data-testid="booking-success"]')?.getClientRects().length),
          invalidCount: invalid.length,
          invalidFields: invalid.slice(0, 6),
          focusInForm: Boolean(q('[data-testid="booking-form"]')?.contains(active))
        };
      });
      const emptyOk = emptyState.dialogVisible && emptyState.formVisible && !emptyState.successVisible && emptyState.invalidCount >= 2 && emptyState.focusInForm;
      await page.reload();
      await page.locator('[data-testid="hero-cta-primary"]').click();
      await page.waitForSelector('[data-testid="booking-dialog"]');
      await page.waitForTimeout(100);
      await page.fill('[data-testid="booking-name"]', 'Rowan Vale');
      await page.fill('[data-testid="booking-email"]', 'rowan@example');
      await page.fill('[data-testid="booking-bookshop"]', 'Paper & Thread Books');
      await page.selectOption('[data-testid="booking-doors"]', '2');
      await page.locator('[data-testid="booking-submit"]').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="booking-email"]')?.getAttribute('aria-invalid') === 'true', null, { timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(100);
      const state = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const email = q('[data-testid="booking-email"]');
        const describedBy = email?.getAttribute('aria-describedby') || '';
        const error = describedBy ? document.getElementById(describedBy) : null;
        const success = q('[data-testid="booking-success"]');
        const dialog = q('[data-testid="booking-dialog"]');
        return {
          dialogVisible: Boolean(dialog && dialog.getClientRects().length),
          formVisible: Boolean(q('[data-testid="booking-form"]') && q('[data-testid="booking-form"]').getClientRects().length),
          successVisible: Boolean(success && success.getClientRects().length),
          emailInvalid: email?.getAttribute('aria-invalid'),
          errorText: error ? error.textContent.replace(/\s+/g, ' ').trim() : null,
          errorVisible: Boolean(error && error.getClientRects().length),
          focusOnEmail: document.activeElement === email,
          nameValue: q('[data-testid="booking-name"]')?.value,
          emailValue: email?.value
        };
      });
      const ev = await snap(page, 'desktop-1440-booking-invalid.png');
      const yes = emptyOk && state.dialogVisible && state.formVisible && !state.successVisible
        && state.emailInvalid === 'true' && state.errorVisible && /valid email/i.test(state.errorText || '')
        && state.focusOnEmail && state.nameValue === 'Rowan Vale' && state.emailValue === 'rowan@example';
      record(
        'F3', 'functional',
        'Booking validation keeps the form open',
        'Submitting an invalid email keeps the dialog and form open, shows an associated inline email error containing “valid email”, marks the field aria-invalid and moves focus to it; no success state appears.',
        yes,
        'empty=' + JSON.stringify(emptyState) + ', dialog=' + state.dialogVisible + ', form=' + state.formVisible + ', success=' + state.successVisible + ', invalid=' + state.emailInvalid + ', error=' + state.errorText + ', focus=' + state.focusOnEmail,
        { emptyState, ...state },
        [ev]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Functional: successful booking ---------------- */
  {
    const { page, recorder } = await openFreshPage(context, distDir, DESKTOP);
    try {
      await page.locator('[data-testid="hero-cta-primary"]').click();
      await page.waitForSelector('[data-testid="booking-dialog"]');
      await page.waitForTimeout(100);
      await page.fill('[data-testid="booking-name"]', 'Rowan Vale');
      await page.fill('[data-testid="booking-email"]', 'rowan@paperthread.example');
      await page.fill('[data-testid="booking-bookshop"]', 'Paper & Thread Books');
      await page.selectOption('[data-testid="booking-doors"]', '2');
      await page.locator('[data-testid="booking-submit"]').click();
      await page.waitForSelector('[data-testid="booking-success"]');
      await page.waitForTimeout(100);
      const success = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const box = q('[data-testid="booking-success"]');
        const dialog = q('[data-testid="booking-dialog"]');
        const text = box ? box.textContent.replace(/\s+/g, ' ').trim() : '';
        return {
          successVisible: Boolean(box && box.getClientRects().length),
          successText: text,
          dialogVisible: Boolean(dialog && dialog.getClientRects().length),
          formVisible: Boolean(q('[data-testid="booking-form"]') && q('[data-testid="booking-form"]').getClientRects().length),
          ariaModal: dialog?.getAttribute('aria-modal'),
          closeButton: Boolean(q('[data-testid="booking-close"]')?.getClientRects().length)
        };
      });
      const ev = await snap(page, 'desktop-1440-booking-success.png');
      const externalAfterSubmit = recorder.external.length;
      const failedAfterSubmit = recorder.failed.length;
      await page.locator('[data-testid="booking-success-close"]').click();
      await page.waitForFunction(() => !document.querySelector('[data-testid="booking-dialog"]'), null, { timeout: 2000 });
      await page.waitForTimeout(120);
      const afterClose = await page.evaluate(() => ({
        dialogVisible: Boolean(document.querySelector('[data-testid="booking-dialog"]')?.getClientRects().length),
        focusOnOpener: document.activeElement === document.querySelector('[data-testid="hero-cta-primary"]')
      }));
      const yes = success.successVisible && success.dialogVisible && !success.formVisible && success.ariaModal === 'true' && success.closeButton
        && success.successText.includes('Rowan') && success.successText.includes('rowan@paperthread.example') && success.successText.includes('Paper & Thread Books')
        && externalAfterSubmit === 0 && failedAfterSubmit === 0
        && !afterClose.dialogVisible && afterClose.focusOnOpener;
      record(
        'F4', 'functional',
        'Valid booking reaches an in-dialog success state',
        'A valid submission replaces the form with a visible success state inside the still-open modal, echoes the sender name, email and bookshop, makes no external or failed network request, and closing returns focus to the opener.',
        yes,
        'success=' + success.successVisible + ', dialog=' + success.dialogVisible + ', form=' + success.formVisible + ', external=' + externalAfterSubmit + ', failed=' + failedAfterSubmit + ', closeFocus=' + afterClose.focusOnOpener,
        { success, externalAfterSubmit, failedAfterSubmit, afterClose },
        [ev]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Visual: mobile reflow ---------------- */
  {
    const { page } = await openFreshPage(context, distDir, MOBILE);
    try {
      const metrics = await page.evaluate(() => {
        const bounds = (selector) => {
          const el = document.querySelector(selector);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left };
        };
        const hero = document.querySelector('[data-testid="hero"]');
        const cols = hero ? getComputedStyle(hero).gridTemplateColumns : '';
        const cards = [...document.querySelectorAll('[data-testid="features"] .feature-card, [data-testid="pricing"] .plan-card')].map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, width: r.width };
        });
        const sections = ['[data-testid="hero"]', '[data-testid="hero-panel"]', '[data-testid="features"]', '[data-testid="testimonials"]', '[data-testid="pricing"]', '[data-testid="faq"]', '[data-testid="closing-cta"]', '[data-testid="site-footer"]'].map((sel) => {
          const el = document.querySelector(sel);
          if (!el) return { sel, exists: false };
          const r = el.getBoundingClientRect();
          return { sel, exists: true, left: r.left, right: r.right, width: r.width };
        });
        return {
          viewport: { width: innerWidth, height: innerHeight },
          scrollWidth: document.documentElement.scrollWidth,
          h1: bounds('[data-testid="hero-title"]'),
          h1FontSize: parseFloat(getComputedStyle(document.querySelector('[data-testid="hero-title"]')).fontSize),
          primary: bounds('[data-testid="hero-cta-primary"]'),
          heroColumns: cols,
          heroColumnCount: cols.trim().split(/\s+/).filter(Boolean).length,
          cards,
          sections,
          featureCards: document.querySelectorAll('[data-testid="features"] .feature-card').length,
          planCards: document.querySelectorAll('[data-testid="pricing"] .plan-card').length
        };
      });
      const evHero = await snap(page, 'mobile-390-hero.png');
      const evFull = await snap(page, 'mobile-390-full.png', true);
      await scrollToSection(page, '#pricing', 78);
      const evPrice = await snap(page, 'mobile-390-pricing.png');
      const within = (r) => r && r.left >= -1 && r.right <= MOBILE.width + 1;
      const yes = metrics.scrollWidth <= MOBILE.width + 1
        && metrics.h1 && within(metrics.h1) && metrics.h1.width > 0 && metrics.h1FontSize >= 40
        && metrics.primary && within(metrics.primary) && metrics.primary.height >= 44
        && metrics.heroColumnCount === 1
        && metrics.featureCards === 3 && metrics.planCards === 3
        && metrics.cards.every((c) => c.left >= -1 && c.right <= MOBILE.width + 1)
        && metrics.sections.every((s) => s.exists && s.left >= -1 && s.right <= MOBILE.width + 1);
      record(
        'V3', 'visual',
        'Mobile single-column reflow',
        'At 390x844: no horizontal overflow, the hero uses one grid column, headline and primary CTA are visible and within the viewport, all three feature and plan cards exist and every major section stays inside the viewport.',
        yes,
        'scrollWidth=' + metrics.scrollWidth + '/' + metrics.viewport.width + ', heroColumns=' + metrics.heroColumnCount + ', cards=' + metrics.featureCards + '+' + metrics.planCards + ', h1=' + (metrics.h1 ? metrics.h1.width.toFixed(0) + 'x' + metrics.h1.height.toFixed(0) : 'missing'),
        metrics,
        [evHero, evFull, evPrice]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Visual: overlay clarity ---------------- */
  {
    const { page } = await openFreshPage(context, distDir, MOBILE);
    try {
      await page.locator('[data-testid="menu-toggle"]').click();
      await page.waitForSelector('[data-testid="mobile-menu"]');
      await page.waitForTimeout(200);
      const menu = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="mobile-menu"]');
        const r = el?.getBoundingClientRect();
        const bg = el ? getComputedStyle(el).backgroundColor : '';
        const bgParts = bg.match(/rgba?\(([^)]+)\)/);
        const alpha = bgParts ? (bgParts[1].split(',').length > 3 ? Number(bgParts[1].split(',')[3]) : 1) : 0;
        const links = el ? [...el.querySelectorAll('a[href]')].filter((a) => a.getClientRects().length).map((a) => { const b = a.getBoundingClientRect(); return { height: b.height, width: b.width }; }) : [];
        return {
          visible: Boolean(el && el.getClientRects().length),
          rect: r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } : null,
          background: bg,
          backgroundAlpha: alpha,
          expanded: document.querySelector('[data-testid="menu-toggle"]')?.getAttribute('aria-expanded'),
          linkCount: links.length,
          minLinkHeight: links.length ? Math.min(...links.map((l) => l.height)) : 0
        };
      });
      const evMenu = await snap(page, 'mobile-390-menu-open.png');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(140);
      await page.locator('[data-testid="hero-cta-primary"]').click();
      await page.waitForSelector('[data-testid="booking-dialog"]');
      await page.waitForTimeout(180);
      const modal = await page.evaluate(() => {
        const dialog = document.querySelector('[data-testid="booking-dialog"]');
        const scrim = document.querySelector('[data-testid="booking-scrim"]');
        const r = dialog?.getBoundingClientRect();
        const bg = scrim ? getComputedStyle(scrim).backgroundColor : '';
        const bgParts = bg.match(/rgba?\(([^)]+)\)/);
        const alpha = bgParts ? (bgParts[1].split(',').length > 3 ? Number(bgParts[1].split(',')[3]) : 1) : 0;
        const close = document.querySelector('[data-testid="booking-close"]')?.getBoundingClientRect();
        return {
          dialogVisible: Boolean(dialog && dialog.getClientRects().length),
          rect: r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } : null,
          scrimVisible: Boolean(scrim && scrim.getClientRects().length),
          scrimBackground: bg,
          scrimAlpha: alpha,
          heading: dialog?.querySelector('h2')?.textContent.replace(/\s+/g, ' ').trim() || '',
          focusInside: Boolean(dialog && (dialog === document.activeElement || dialog.contains(document.activeElement))),
          closeSize: close ? { width: close.width, height: close.height } : null
        };
      });
      const evModal = await snap(page, 'mobile-390-booking.png');
      const menuOk = menu.visible && menu.rect && menu.rect.left >= -1 && menu.rect.right <= MOBILE.width + 1
        && menu.expanded === 'true' && menu.backgroundAlpha >= 0.92 && menu.linkCount >= 3 && menu.minLinkHeight >= 44;
      const modalOk = modal.dialogVisible && modal.rect && modal.rect.left >= 0 && modal.rect.right <= MOBILE.width + 1 && modal.rect.top >= 0 && modal.rect.bottom <= MOBILE.height + 1
        && modal.rect.width >= 300 && modal.rect.height >= 300 && modal.scrimVisible && modal.scrimAlpha >= 0.5
        && /book a walkthrough/i.test(modal.heading) && modal.focusInside && modal.closeSize && modal.closeSize.width >= 44 && modal.closeSize.height >= 44;
      record(
        'V4', 'visual',
        'Clear menu and modal open states',
        'At 390x844 the open menu has an opaque paper surface, at least three links and 44px-high rows; the booking dialog has a scrim with alpha at least 0.5, fits the viewport, moves focus inside, shows the walkthrough heading and has a 44px close control.',
        menuOk && modalOk,
        'menu=' + (menuOk ? 'clear' : 'unclear') + '/links=' + menu.linkCount + '/alpha=' + menu.backgroundAlpha + ', modal=' + (modalOk ? 'clear' : 'unclear') + '/scrim=' + modal.scrimAlpha + '/focus=' + modal.focusInside + '/close=' + (modal.closeSize ? modal.closeSize.width + 'x' + modal.closeSize.height : 'missing'),
        { menu, modal },
        [evMenu, evModal]
      );
    } finally {
      await page.close();
    }
  }

  /* ---------------- Quantitative: controls, overflow, contrast ---------------- */
  {
    const controls = async (page) => page.evaluate(() => {
      const nodes = [...document.querySelectorAll('a[href], button, input, select, textarea, [role="button"]')];
      const visible = nodes.filter((el) => {
        if (el.closest('[hidden]')) return false;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }).map((el) => {
        const r = el.getBoundingClientRect();
        return { label: (el.getAttribute('aria-label') || el.textContent || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 34), width: r.width, height: r.height };
      });
      return {
        count: visible.length,
        minWidth: visible.length ? Math.min(...visible.map((v) => v.width)) : null,
        minHeight: visible.length ? Math.min(...visible.map((v) => v.height)) : null,
        below44: visible.filter((v) => v.width < 43.99 || v.height < 43.99).slice(0, 12)
      };
    });

    const contrast = async (page) => page.evaluate(() => {
      const parse = (value) => {
        const m = String(value).match(/rgba?\(([^)]+)\)/);
        if (!m) return { r: 0, g: 0, b: 0, a: 0 };
        const p = m[1].split(',').map((v) => parseFloat(v.trim()));
        return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
      };
      const blend = (fg, bg) => ({
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
        a: 1
      });
      const lum = (c) => {
        const v = [c.r, c.g, c.b].map((x) => {
          const s = x / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
      };
      const backgroundOf = (el) => {
        const layers = [];
        let cur = el;
        while (cur) {
          const c = parse(getComputedStyle(cur).backgroundColor);
          if (c.a > 0) {
            layers.push(c);
            if (c.a >= 0.999) break;
          }
          cur = cur.parentElement;
        }
        let bg = { r: 255, g: 255, b: 255, a: 1 };
        for (let i = layers.length - 1; i >= 0; i -= 1) bg = blend(layers[i], bg);
        return bg;
      };
      const pick = {
        'hero-lede': '[data-testid="hero-lede"]',
        'hero-eyebrow': '[data-testid="hero-eyebrow"]',
        'primary-cta': '[data-testid="hero-cta-primary"]',
        'featured-plan-note': '[data-testid="plan-studio"] .plan-note',
        'starter-plan-note': '[data-testid="plan-starter"] .plan-note',
        'footer-fine': '.footer-fine',
        'story-quote': '.story-card blockquote'
      };
      const out = {};
      for (const [name, selector] of Object.entries(pick)) {
        const el = document.querySelector(selector);
        if (!el) {
          out[name] = { error: 'missing' };
          continue;
        }
        const bg = backgroundOf(el);
        const fg = blend(parse(getComputedStyle(el).color), bg);
        const l1 = lum(fg);
        const l2 = lum(bg);
        out[name] = { ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), foreground: getComputedStyle(el).color, background: bg };
      }
      return out;
    });

    const desktop = await openFreshPage(context, distDir, DESKTOP);
    const mobile = await openFreshPage(context, distDir, MOBILE);
    try {
      const desktopOverflow = await desktop.page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: innerWidth }));
      const desktopControls = await controls(desktop.page);
      const desktopContrast = await contrast(desktop.page);
      const mobileOverflow = await mobile.page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: innerWidth }));
      const mobileControlsClosed = await controls(mobile.page);
      await mobile.page.locator('[data-testid="menu-toggle"]').click();
      await mobile.page.waitForSelector('[data-testid="mobile-menu"]');
      await mobile.page.waitForTimeout(100);
      const mobileControlsMenu = await controls(mobile.page);
      await mobile.page.keyboard.press('Escape');
      await mobile.page.waitForTimeout(120);
      await mobile.page.locator('[data-testid="hero-cta-primary"]').click();
      await mobile.page.waitForSelector('[data-testid="booking-dialog"]');
      await mobile.page.waitForTimeout(100);
      const mobileControlsModal = await controls(mobile.page);
      const mobileContrast = await contrast(mobile.page);

      const controlStates = [mobileControlsClosed, mobileControlsMenu, mobileControlsModal];
      const minWidth = Math.min(...controlStates.map((s) => s.minWidth ?? Infinity));
      const minHeight = Math.min(...controlStates.map((s) => s.minHeight ?? Infinity));
      const below44 = controlStates.flatMap((s) => s.below44);
      const contrastEntries = [
        ...Object.entries(desktopContrast).map(([k, v]) => ({ viewport: 'desktop', name: k, ratio: v.ratio ?? null, error: v.error || null })),
        ...Object.entries(mobileContrast).map(([k, v]) => ({ viewport: 'mobile', name: k, ratio: v.ratio ?? null, error: v.error || null }))
      ];
      const minContrast = Math.min(...contrastEntries.map((e) => e.ratio ?? 0));
      const yes = desktopOverflow.scrollWidth <= DESKTOP.width + 1 && mobileOverflow.scrollWidth <= MOBILE.width + 1
        && controlStates.every((s) => s.count > 0) && minWidth >= 43.99 && minHeight >= 43.99 && below44.length === 0
        && contrastEntries.length === 14 && contrastEntries.every((e) => e.ratio !== null && e.ratio >= 4.5);
      record(
        'Q2', 'quantitative',
        'Overflow, touch targets and text contrast',
        'At 1440x900 and 390x844 the document scrollWidth does not exceed the viewport; every visible link, button and form control on mobile (menu closed, menu open and dialog open) is at least 44x44px; seven sampled text/background pairs meet 4.5:1 contrast at both viewports.',
        yes,
        'overflow=' + desktopOverflow.scrollWidth + '/' + desktopOverflow.innerWidth + ' & ' + mobileOverflow.scrollWidth + '/' + mobileOverflow.innerWidth + ', controls=' + controlStates.map((s) => s.count).join('+') + ', min=' + fmt(minWidth) + 'x' + fmt(minHeight) + ', below44=' + below44.length + ', minContrast=' + fmt(minContrast, 2),
        { desktopOverflow, mobileOverflow, controls: { closed: mobileControlsClosed, menu: mobileControlsMenu, modal: mobileControlsModal }, below44, contrast: contrastEntries, desktopContrast, mobileContrast },
        []
      );
    } finally {
      await desktop.page.close();
      await mobile.page.close();
    }
  }

  /* ---------------- Runtime health and external isolation ---------------- */
  {
    const desktop = await openFreshPage(context, distDir, DESKTOP);
    const mobile = await openFreshPage(context, distDir, MOBILE);
    try {
      const d = desktop.page;
      await d.locator('[data-testid="hero-cta-secondary"]').click();
      await d.waitForTimeout(300);
      await d.locator('[data-testid="billing-annual"]').click();
      await d.waitForTimeout(80);
      await d.locator('[data-testid="billing-monthly"]').click();
      await d.locator('[data-testid="faq-question-0"]').click();
      await d.locator('[data-testid="header-booking"]').click();
      await d.waitForSelector('[data-testid="booking-dialog"]');
      await d.waitForTimeout(80);
      await d.keyboard.press('Escape');
      await d.waitForTimeout(120);

      const m = mobile.page;
      await m.locator('[data-testid="menu-toggle"]').click();
      await m.waitForSelector('[data-testid="mobile-menu"]');
      await m.waitForTimeout(80);
      await m.keyboard.press('Escape');
      await m.waitForTimeout(80);
      await m.keyboard.press('Escape');
      await m.waitForTimeout(80);
      await m.locator('[data-testid="hero-cta-primary"]').click();
      await m.waitForSelector('[data-testid="booking-dialog"]');
      await m.waitForTimeout(80);
      await m.keyboard.press('Escape');
      await m.waitForTimeout(100);

      const desktopState = await d.evaluate(() => ({
        readyState: document.readyState,
        rootChildren: document.querySelector('#root')?.children.length || 0,
        bodyTextLength: document.body.innerText.length
      }));
      const mobileState = await m.evaluate(() => ({
        readyState: document.readyState,
        rootChildren: document.querySelector('#root')?.children.length || 0,
        bodyTextLength: document.body.innerText.length
      }));
      const summarize = (pageRecorder) => ({
        totalRequests: pageRecorder.requests.length,
        localRequests: pageRecorder.requests.filter((r) => !r.external).length,
        externalRequests: pageRecorder.external.length,
        externalUrls: pageRecorder.external.slice(0, 5),
        failedRequests: pageRecorder.failed.length,
        failed: pageRecorder.failed.slice(0, 5),
        consoleErrors: pageRecorder.consoleErrors.length,
        consoleErrorTexts: pageRecorder.consoleErrors.slice(0, 5),
        pageErrors: pageRecorder.pageErrors.length,
        pageErrorTexts: pageRecorder.pageErrors.slice(0, 5)
      });
      const rd = summarize(desktop.recorder);
      const rm = summarize(mobile.recorder);
      const yes = desktopState.readyState === 'complete' && desktopState.rootChildren > 0 && desktopState.bodyTextLength > 1000
        && mobileState.readyState === 'complete' && mobileState.rootChildren > 0 && mobileState.bodyTextLength > 1000
        && rd.externalRequests === 0 && rd.failedRequests === 0 && rd.consoleErrors === 0 && rd.pageErrors === 0
        && rm.externalRequests === 0 && rm.failedRequests === 0 && rm.consoleErrors === 0 && rm.pageErrors === 0;
      record(
        'Q3', 'quantitative',
        'Clean runtime with no external requests',
        'After a desktop and mobile journey covering navigation, pricing, FAQ, menu and dialog: the app is rendered, uncaught errors, console errors, failed requests and non-test-origin requests are all zero at both viewports.',
        yes,
        'desktop=' + rd.localRequests + ' local/' + rd.externalRequests + ' external/' + rd.failedRequests + ' failed/' + rd.consoleErrors + ' console/' + rd.pageErrors + ' page, mobile=' + rm.localRequests + ' local/' + rm.externalRequests + ' external/' + rm.failedRequests + ' failed/' + rm.consoleErrors + ' console/' + rm.pageErrors + ' page',
        { desktopState, mobileState, desktop: rd, mobile: rm },
        []
      );
    } finally {
      await desktop.page.close();
      await mobile.page.close();
    }
  }
} finally {
  await browser.close();
}

const rules = RULE_ORDER.map((id) => results.get(id)).filter(Boolean);
const missing = RULE_ORDER.filter((id) => !results.has(id));
const passed = rules.filter((rule) => rule.yes).length;
const report = {
  schema: 'tometally-bench-score-v1',
  label: args.label || path.basename(path.dirname(distDir)),
  generated_at: generatedAt,
  site: 'Built dist served to Chromium through local request interception; no external network.',
  browser: 'Chromium via Playwright, channel=' + (browserChannel || 'bundled'),
  browser_version: browserVersion,
  viewports: { desktop: DESKTOP, mobile: MOBILE },
  rule_count: RULE_ORDER.length,
  rules,
  missing_rules: missing,
  screenshots,
  summary: {
    passed,
    total: RULE_ORDER.length,
    failed: RULE_ORDER.length - passed,
    verdict: passed === RULE_ORDER.length && missing.length === 0 ? 'pass' : 'fail',
    visual_passed: rules.filter((r) => r.category === 'visual' && r.yes).length,
    functional_passed: rules.filter((r) => r.category === 'functional' && r.yes).length,
    quantitative_passed: rules.filter((r) => r.category === 'quantitative' && r.yes).length
  }
};
await fs.mkdir(path.dirname(outFile), { recursive: true });
await fs.writeFile(outFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log('[tometally] ' + (report.label || 'site') + ' ' + passed + '/' + RULE_ORDER.length + ' rules passed; verdict=' + report.summary.verdict + '; report=' + rel(outFile));
for (const rule of rules) {
  console.log('  ' + rule.id + ' ' + (rule.yes ? 'yes' : 'no ') + '  ' + rule.observed);
}
process.exitCode = report.summary.verdict === 'pass' ? 0 : 1;
