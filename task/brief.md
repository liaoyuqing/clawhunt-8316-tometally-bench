# TomeTally — landing page commission

**A fictional, synthetic brief for a Visual Coding task.**  
Scenario: SaaS landing page · Difficulty: medium · Deliverable: a responsive, interactive marketing site built with code.

This is the original, candidate-facing requirement. Read it as three notes from a small team: the founder's first brief, a growth revision, and a design revision. The later notes add detail; nothing in the earlier notes is withdrawn unless stated.

---

## Note 1 — Founder's brief

**From:** Elin Hart, founder (fictional)  
**Date:** 3 February 2026  
**Subject:** A landing page that sounds like our shop, not a software brochure

We are **TomeTally**, a fictional software product for independent bookshops with one to ten doors. Our promise is plain: a quiet operating system for the shop floor. It keeps stock honest, makes standing-order subscriptions feel like a hand-written note, and helps readings and workshops fill their rooms.

We need a single English marketing page. It should feel like a good independent bookshop — warm, literate, practical, a little stubborn — and nothing like a generic software template. The audience is owner-operators, not procurement departments. They run the counter, unpack the boxes, close up at night and do not want a platform they have to manage.

The first version should have:

- a hero with the headline **“Every book, accounted for.”**, a short explanation, **two calls to action**, and an original product/illustration panel;
- three product jobs: **Stock, without the guesswork**; **Subscriptions with a pulse**; **Rooms that fill themselves**;
- three shop stories, invented for this project (no real customers, reviews or survey data);
- pricing for **Starter, Studio, Shopfront**, with the copy in `input/pricing.json`;
- an FAQ that answers honest questions about trial, billing, email and day-to-day setup;
- a closing call to action and a footer;
- the primary action **“Book a walkthrough”**, opening a booking dialog.

All shop names, people, quotes, titles and figures are invented. TomeTally is a fictional demo, and the page should say so in the footer. There is no payment provider, email service, account system or analytics. The site may be a front end only; content is not read from a live back end.

Please write the interface copy from scratch. Do not borrow text, logos, photography, reviews or interface patterns from an existing bookshop or SaaS company. The supplied items in `input/` are the factual and visual starting points; the reference board is a direction, not a screen to trace.

---

## Note 2 — Growth revision

**From:** Nico Ames, growth lead (fictional)  
**Date:** 7 February 2026  
**Subject:** Make the pricing and booking states real

The first brief is right. Two things need to be demonstrably interactive rather than static:

1. **Monthly / annual billing.** The page starts on monthly. A two-state control switches all three plans at once. Monthly prices are **$19, $47, $103** per month. Annual prices are **$15, $39, $86** per month, with a once-a-year total of **$180, $468, $1,032** respectively. The control must make its selected state clear to the eye and to assistive technology (for example, pressed state on a two-button group). Switching back to monthly must restore the monthly prices. Use `input/pricing.json` as the source of truth. No urgency timers, fake discounts or invented “limited offer” copy.

2. **A real booking dialog.** Every primary call to action opens the same dialog. Fields: **Your name**, **Email**, **Bookshop**, **Doors you run** (1–10). On submit:
   - an empty name, an invalid email, an empty bookshop or an unchosen door count must keep the dialog and form open, mark the offending field invalid, show an inline message next to that field, and move focus to the first invalid field;
   - a valid submission replaces the form with an in-dialog success state that echoes the person's name, email and bookshop, and is clearly a local demonstration. Nothing may be sent over the network; closing the dialog returns focus to the element that opened it.

   Test email `rowan@shop.example` (valid) and `rowan@example` (invalid). The form must work without a back end. Use a proper `<form>` and labels; pressing Enter in a text field should behave like a normal form submission.

3. **FAQ.** Each question is a real button with `aria-expanded` and `aria-controls`. Enter and Space toggle the matching answer. Start with all answers closed. Focus stays on the question button after toggling. The questions and answers are supplied in `input/facts.json` — you may sharpen the wording, but keep the meaning.

The header navigation points at the desk, pricing and questions sections using in-page anchors. Under 860px the primary navigation collapses behind a menu button. Opening the menu shows the same destinations plus a call to action. **Escape** closes the menu and returns keyboard focus to the menu button; choosing a menu link closes the menu and travels to its section.

---

## Note 3 — Design revision

**From:** Sofia Maren, design lead (fictional)  
**Date:** 11 February 2026  
**Subject:** Make it feel like one shop, not a component library

Use the attached `input/reference-board.png` (source: `reference-board.svg`) and the numbers in `input/brand-tokens.json`. The direction is a **paper-and-ink editorial shop**: warm ivory paper, deep ink-green text and frames, vermilion as the sharp accent, mustard for labels and a few warm highlights. Display type is a serif stack (Iowan Old Style / Palatino / Georgia or similar system serif); body is a sans-serif stack (Avenir Next / Segoe UI / Arial or similar). No web-font or image requests at runtime.

The look should come from composition and drawn detail, not decoration:

- asymmetric editorial hero at desktop: large serif headline, subtle vermilion italic accent, generous paper space, complete illustration/ledger panel inside the first screen at 1440×900;
- original vector book-spine illustration or equivalent hand-built visual, with a small product panel / ledger card; no stock photography, no icon packs, no emoji illustrations;
- generous section rhythm, fine rules, small caps labels, asymmetric grids, a dark ink interlude for the shop stories and a mustard closing panel;
- one coherent art direction across hero, three feature cards and three price cards; the page should not look like six unrelated templates.

Responsive and inclusive behaviour is part of the design, not cleanup:

- At **390×844** the layout is a single column, nothing is clipped, the headline and primary CTA are visible without sideways scrolling, and the document must not scroll horizontally at either 390px or 1440px.
- Interactive controls on mobile (links, buttons, inputs, selects, including inside the menu and dialog) must have at least a **44×44px** hit box.
- Sampled body, label, button, plan-note and footer text/background pairs must meet **4.5:1** contrast. Keep the supplied palette; if you introduce a lighter neutral for secondary copy, it still has to pass.
- Use visible focus styles, semantic landmarks and labelled form fields. Respect `prefers-reduced-motion` by disabling smooth scrolling and non-essential transitions/animations.
- No runtime request may leave the page's own origin: no analytics, fonts, images, icons or APIs from third parties. A runtime with no uncaught or console errors is expected.

The footer must state plainly that TomeTally is a fictional product and that every shop, person, quote and figure is synthetic. A prototype notice in the booking success state is also required; the page must never imply that a real request was sent.

---

## Fact sheet

Use `input/facts.json`, `input/pricing.json` and `input/brand-tokens.json` as the canonical content and visual inputs.

| Area | Required content |
| --- | --- |
| Brand | TomeTally — fictional bookshop operations SaaS |
| Audience | Independent bookshops with 1–10 doors |
| Headline | “Every book, accounted for.” |
| Hero CTA | Primary: Book a walkthrough · Secondary: a link to the desk section |
| Features | Stock · Standing orders · Events, using the labels and summaries in the fact sheet |
| Stories | Three synthetic quotes and people from the fact sheet. Mark the section as composite/synthetic. |
| Plans | Starter, Studio, Shopfront. Starter $19/$15; Studio $47/$39 (featured); Shopfront $103/$86 (monthly/annual per month); annual totals $180/$468/$1,032 |
| Toggle | Starts Monthly. Both options expose a pressed state. |
| Booking | Name, valid email, bookshop, door count; inline errors; success echo; no network; focus return |
| FAQ | Five questions, closed by default, keyboard operable |
| Footer | Fictional-product and synthetic-content statement |

## What to hand back

- Complete source code for a responsive, interactive website (React + Vite is welcome but not required; the behaviour and experience are what matter).
- A short README with install, build/test and preview commands, plus any runtime assumptions.
- A statement of which fonts, images and assets you created or used, and their licences. Everything should be original or properly licensed for this task.
- No real personal data, credentials, production customer data, trackers or external service calls.

The reviewers will use the separate rubric, which is not included in this task folder. Build the best real page from the notes and inputs above rather than guessing at hidden checkboxes. Do not use the supplied name, pricing or copy for a real commercial site; this is an original synthetic commission.

## Interpretation notes

- Where a later note adds detail, it overrides an earlier note only on that point.
- The people quoted in the shop stories are invented; do not add real endorsements, ratings, awards or press logos.
- “Annual price” always means the monthly-equivalent price billed yearly, not the total. The total must still be visible in each plan card.
- If you introduce additional microcopy, keep it consistent with the voice and the synthetic-demo disclaimer.
- The page is a static front end. A booking success state is the end of the flow; no email, calendar or payment integration exists.


## Verification thresholds and reviewer checks

The following numeric thresholds are part of the brief, not hidden expectations. They are also published in `input/brand-tokens.json` under `verificationThresholds` so a candidate can self-check.

- Viewports: 1440×900 desktop and 390×844 mobile.
- Hero first screen (1440×900, at scroll position zero): headline, both hero CTAs and the product/illustration panel are fully visible. Both CTAs are at least 44×44px; the panel is at least 360×360px.
- Display headline computes to at least 56px on desktop and at least 40px on mobile; body copy is at least 16px; desktop display is at least 2.5× body size.
- The original hero illustration is at least 300×300px and contains at least nine distinguishable book-spine-like marks. A hand-drawn SVG, CSS composition or equally original coded illustration is acceptable; stock images are not.
- Mobile open menu: surface alpha at least 0.92, at least three visible destination links plus the walkthrough action, rows at least 44px high. Mobile open dialog: scrim alpha at least 0.5, dialog at least 300×300px and fully inside the viewport, focus inside, heading announcing “Book a walkthrough”, close control at least 44×44px.
- Q2 contrast samples (7 roles, 4.5:1 minimum, at desktop and mobile): hero lede on paper; hero eyebrow label (ink on mustard); primary CTA (light on vermilion); featured plan note (light on ink); Starter plan note (soft ink on raised paper); footer fine print (soft ink on paper); shop-story quote (paper on ink). The measurements use the rendered text role and its effective opaque background.
- Mobile hit area means the rendered bounding box of a visible link, button, input, select, textarea or button-like control. Hidden, disabled or covered controls are not counted.
- A rendered page must show at least 1000 characters of visible body copy across its sections.
- `task/brief.md` is authoritative for behaviour; `input/facts.json` and `input/pricing.json` are authoritative for content and numbers; `input/brand-tokens.json` is authoritative for visual tokens and these thresholds. If a later note adds detail, the later note wins; nothing in the earlier notes is withdrawn.
