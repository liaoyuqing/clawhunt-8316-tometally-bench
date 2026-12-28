# Automation hook map

The reference and the mutants share these stable hooks. A different implementation can be scored with the conditions in `rubric.md` by mapping equivalent controls to these names or by providing the same attributes. Hooks are observation points; none of them is a hidden content requirement.

| Area | Hooks | Used by |
| --- | --- | --- |
| Header and navigation | `site-header`, `brand-link`, `desktop-nav`, `menu-toggle`, `mobile-menu`, `header-booking` | V4, F1, Q2, Q3 |
| Hero | `hero`, `hero-title`, `hero-lede`, `hero-eyebrow`, `hero-cta-primary`, `hero-cta-secondary`, `hero-panel` | V1, V2, V3, Q2 |
| Original illustration | `svg[data-testid="book-spine-art"][data-book-spine-art="true"]`, at least nine descendants with `data-spine` | V2 |
| Sections | `features`, `testimonials`, `pricing`, `faq`, `closing-cta`, `site-footer` | V3, Q2, Q3 |
| Cards and type | `.feature-card` inside `features`, `.plan-card` inside `pricing`, `h1` inside `hero-title`, `.lede` / `hero-lede`, `.plan-note` | V2, V3, Q1, Q2 |
| Billing | `billing-toggle`, `billing-monthly`, `billing-annual`; per plan `plan-starter`, `plan-studio`, `plan-shopfront`, each with `-price` and `-note` hooks | F2, Q1 |
| Booking | `booking-dialog`, `booking-scrim`, `booking-close`, `booking-form`, `booking-name`, `booking-email`, `booking-bookshop`, `booking-doors`, `booking-submit`, `booking-success`, `booking-success-close` | V4, F3, F4, Q2, Q3 |
| FAQ | `faq-question-0` to `faq-question-4`, `faq-panel-0` to `faq-panel-4` | F5 |
| Data and tokens | CSS custom properties `--paper`, `--ink`, `--vermilion`, `--mustard`; JSON in `task/input/` | V2, Q1 |

## Q2 contrast samples

The evaluator computes effective foreground/background pairs for these selectors at 1440×900 and 390×844:

1. `[data-testid="hero-lede"]` (body copy on paper)
2. `[data-testid="hero-eyebrow"]` (ink on mustard)
3. `[data-testid="hero-cta-primary"]` (light on vermilion)
4. `[data-testid="plan-studio"] .plan-note` (light alpha on ink)
5. `[data-testid="plan-starter"] .plan-note` (soft ink on raised paper)
6. `.footer-fine` (soft ink on paper)
7. `.story-card blockquote` (paper on ink)

For an alternative design, keep the semantic role of each sample and recalculate using its own computed colours. Alpha text is composited over the nearest opaque background before applying WCAG relative luminance.

## Running the harness

```
npm ci
npm ci --prefix reference/tometally-site
npm run build --prefix reference/tometally-site
npm run test:e2e
```

On Windows the harness launches the installed Microsoft Edge channel by default. Set `PW_CHANNEL=` (empty) to use a bundled Playwright Chromium after `npx playwright install chromium`. The evaluator does not open a listening port and does not fetch external assets: it serves the built `dist/` directory to Chromium through request interception.

## Browser environment note

The harness records `navigator.userAgent` through `browser.version()` and runs with `prefers-reduced-motion: reduce` plus a device scale factor of 1. Screenshots are taken at the CSS-pixel viewports 1440×900 and 390×844.
