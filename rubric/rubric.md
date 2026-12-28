# TomeTally benchmark - binary rubric

**Rule:** all 12 checks must be **yes** (visual 4/4, functional 5/5, quantitative 3/3). One **no** is a fail; there is no weighted average. Each rule below states the observable action, the sufficient YES condition, the disqualifying NO condition, and how to measure it.

- **Reference result:** 12/12 yes - [reference-score.json](evidence/reference-score.json)
- **Negative controls:** 4 real defect builds - [mutant-scores.json](evidence/mutant-scores.json)
- **Machine-readable rules:** [rubric.json](rubric.json)
- **Automation hooks:** [checks/hooks.md](checks/hooks.md)
- **Environment:** built dist served at an isolated test origin, Chromium/Edge headless through Playwright 1.49.1, desktop 1440x900, mobile 390x844, reduced motion on.

> **Two layers, one rule text.** This file is generated from `rubric/rubric.json` (v1.1, after the independent design review). The rule conditions are observable and implementation-neutral: they speak about rendered colours, accessible states and measured geometry - not about CSS variable names or reference-only DOM ids. The bundled `checks/evaluator.mjs` is a reference-conformance harness that uses the stable hooks in `checks/hooks.md`; to score a different implementation, map its equivalent accessible elements to the same conditions. Numerical thresholds published to candidates live in `task/brief.md` and `task/input/brand-tokens.json` (`verificationThresholds`).

## Score sheet

| ID | Group | Binary question | Reference | Mutant that turns it NO |
|---|---|---|---|---|
| V1 | Visual | Are headline, both CTAs and the full product panel in the 1440x900 first screen? | yes | missing-hero-panel |
| V2 | Visual | Do rendered palette roles, type roles and an original visible book illustration hold? | yes | missing-hero-panel |
| V3 | Visual | Does the page reflow to one column at 390px with no clipped sections/cards? | yes | mobile-overflow |
| V4 | Visual | Are menu and dialog open states unambiguous, sized and focused correctly? | yes | - |
| F1 | Functional | Do nav and mobile menu reach sections; does Escape close and return focus? | yes | - |
| F2 | Functional | Does the billing toggle update all three cards and its selected state both ways? | yes | wrong-price |
| F3 | Functional | Does an invalid email keep the form open, mark the field and focus it? | yes | invalid-email-accepted |
| F4 | Functional | Does a valid booking show an in-dialog success echo and return focus? | yes | - |
| F5 | Functional | Do Enter/Space toggle all five FAQ answers while focus stays on the button? | yes | - |
| Q1 | Quantitative | Do all prices and annual totals match the data and the x12 arithmetic? | yes | wrong-price |
| Q2 | Quantitative | Is overflow zero, every mobile control >=44x44px, every sample >=4.5:1? | yes | mobile-overflow |
| Q3 | Quantitative | Are console/page errors, failed or external requests all zero? | yes | - |

## Operating procedure

1. Build the response and identify its built output directory.
2. Open a fresh browser context at 1440x900 with reduced motion and take V1/V2 measurements before any scrolling.
3. Use a fresh context at 390x844 for V3/V4 and the mobile control measurements. Open the menu and dialog when Q2/Q3 count controls/requests.
4. For F1-F5, use a fresh page per flow so earlier state does not mask a defect. Do not rely on pixel-matching the reference; measure the observable conditions.
5. For Q1, parse displayed amounts as numbers (ignore currency symbol and thousands separators) and compare with the canonical pricing JSON; then recompute totals independently.
6. For Q2, calculate contrast from computed colour and the nearest opaque background, compositing any alpha layers first.
7. For Q3, start recording before the first goto and keep the same page through each journey. Count a request as external when its origin differs from the page origin, including blocked attempts.
8. Write one yes/no result per rule with the measured value and at least one evidence path. A missing observation is a **no** (or "not observed"), never an assumed yes.

## Rule cards

### V1 - Desktop hero composition

**Category:** visual  
**Subject:** The built page at 1440x900 CSS pixels, scrolled to the top, with no dialog open.

**Action:** Read the bounding rectangles of the headline, both hero calls to action and the product/illustration panel; read window.scrollY and the headline text.

**YES only if all hold**
- scrollY is 0 and the page is at its origin.
- Headline is visible, contains 'Every book' and 'accounted', and lies completely inside the 1440x900 viewport.
- Both hero calls to action are visible, are at least 44px in both dimensions, and lie completely inside the viewport.
- The product/illustration panel is visible, is at least 360x360px, and lies completely inside the viewport.

**NO if any hold**
- Any element is missing, hidden, zero-sized, clipped or crosses a viewport edge.
- Either CTA is smaller than 44px in either dimension.
- The panel is smaller than 360x360px or the page has already been scrolled when measured.

**Measurement:** document.querySelector(selector).getBoundingClientRect() at the top of the page; visibility through getClientRects() and non-zero rectangle.  
**Threshold:** scrollY=0; all four rectangles inside 1440x900; CTA >=44x44px; panel >=360x360px.  
**Automated check:** `evaluator.mjs rule V1; hooks hero-title, hero-cta-primary, hero-cta-secondary, hero-panel.`  
**Evidence:** rubric/evidence/screenshots/desktop-1440-hero.png plus V1 metrics in rubric/evidence/reference-score.json.

### V2 - Consistent and original art direction

**Category:** visual  
**Subject:** The default desktop page in computed-style terms (no dependency on specific CSS variable names).

**Action:** Inspect the rendered colours and computed font sizes of the page: body paper, headline ink, italic accent, eyebrow badge, raised plan card, lede, feature border, story band and closing panel; inspect headline and body family/size; and verify a visible original book-themed illustration is large enough and contains at least nine distinguishable spine marks.

**YES only if all hold**
- Rendered colours in role: body background = #F3EBDD paper; headline = #16352B ink; italic accent = #B83A2B vermilion; eyebrow = #E6B23B mustard; price card = #FBF7EE raised paper; lede = #4C5E54 soft ink; feature rule = #D3C5AE; story band = #16352B ink; closing panel = #E6B23B mustard.
- Headline uses a serif family and computes to at least 56px; body copy uses a sans-serif family and lede is at least 16px; headline is at least 2.5x body size.
- A visible original book-themed illustration (hand-drawn SVG, CSS composition or equivalent) at least 300x300px with at least nine distinguishable spine marks appears in the hero.
- No replacement stock image or external font is used.

**NO if any hold**
- Any rendered role colour differs from the supplied palette.
- The headline or body falls back to a mismatched generic family or the type scale falls below the threshold.
- The original illustration is missing, hidden, smaller than 300x300px, or has fewer than nine spine marks.

**Measurement:** Computed styles of body, hero-title, hero-accent, hero-eyebrow, plan-starter, hero-lede, feature-card and section backgrounds (normalised to hex); font-family/size; illustration getBoundingClientRect and spine count.  
**Threshold:** 9 rendered colour roles exact; display >=56px; lede >=16px; display >=2.5x body; illustration >=300x300px with >=9 spine marks.  
**Automated check:** `evaluator.mjs rule V2; hook map rubric/checks/hooks.md.`  
**Evidence:** rubric/evidence/screenshots/desktop-1440-features.png and full-page capture; V2 metrics in reference-score.json.

### V3 - Mobile single-column reflow

**Category:** visual  
**Subject:** The built page at 390x844 CSS pixels.

**Action:** Measure document scrollWidth, the hero grid columns, headline and CTA rectangles, then check all major sections and the three feature and three plan cards for horizontal containment.

**YES only if all hold**
- document scrollWidth <= viewport width + 1px.
- Hero grid resolves to exactly one column.
- Headline is visible, at least 40px, and inside the viewport; the primary CTA is visible, at least 44px high, and inside the viewport.
- Three feature cards and three plan cards exist and all six plus every major section sit within the viewport width.

**NO if any hold**
- Horizontal scrolling appears, the hero keeps multiple columns, headline or CTA is clipped, or any section/card crosses the viewport edge.

**Measurement:** document.documentElement.scrollWidth; getComputedStyle(hero).gridTemplateColumns; getBoundingClientRect for cards and sections.  
**Threshold:** scrollWidth <= 391; one hero column; 3+3 cards; all measured left >= -1 and right <= 391.  
**Automated check:** `evaluator.mjs rule V3; hooks hero, hero-title, hero-cta-primary, hero-panel, features, pricing, testimonials, faq, closing-cta, site-footer.`  
**Evidence:** screenshots/mobile-390-hero.png, mobile-390-full.png, mobile-390-pricing.png; V3 metrics.

### V4 - Clear menu and modal open states

**Category:** visual  
**Subject:** Open navigation and open booking dialog at 390x844.

**Action:** Open the menu and inspect its surface, links and trigger state; open booking and inspect its scrim, dialog bounds, heading, focus and close control.

**YES only if all hold**
- Open menu is visible, spans the viewport width, has an opaque/at-least-0.92-alpha background, aria-expanded=true on the toggle, at least three visible links and links at least 44px high.
- Booking dialog is visible and fits inside 390x844, at least 300x300px, with a scrim of at least 0.5 alpha.
- Dialog heading reads 'Book a walkthrough', focus is inside the dialog, and its close control is at least 44x44px.

**NO if any hold**
- The menu or scrim is transparent/absent, menu has fewer than three links, links are under 44px high, or the dialog is clipped, unfocused or lacks a 44px close control.

**Measurement:** getComputedStyle backgroundColor alpha parsing, getBoundingClientRect, document.activeElement containment, ARIA attributes.  
**Threshold:** menu alpha >=0.92, >=3 links, link height >=44; dialog inside viewport, scrim alpha >=0.5, focus inside, close >=44x44.  
**Automated check:** `evaluator.mjs rule V4; hooks menu-toggle, mobile-menu, booking-dialog, booking-scrim, booking-close.`  
**Evidence:** screenshots/mobile-390-menu-open.png and mobile-390-booking.png; V4 metrics.

### F1 - In-page navigation, breakpoint and mobile menu escape

**Category:** functional  
**Subject:** Desktop navigation at 1440x900, the 859/860px breakpoint and mobile navigation at 390x844.

**Action:** Click the desktop nav Desk, Questions and Pricing links; check 859px and 860px viewport header state; open the mobile menu, press Escape, then reopen it and choose Pricing from inside.

**YES only if all hold**
- Desktop nav links reach the desk, pricing and questions sections (#desk, #pricing, #questions each become the hash and the target top is inside the viewport).
- At 859px the desktop nav is hidden and the menu toggle is visible; at 860px the desktop nav is visible and the toggle hidden.
- Mobile menu opens with aria-expanded=true and visible menu.
- Escape closes the menu, sets aria-expanded=false, hides it, and makes the menu toggle the active element.
- Reopening and activating Pricing closes the menu, sets #pricing and brings the section into view.

**NO if any hold**
- Any anchor does not reach its target, the breakpoint is wrong, Escape leaves the menu open or focus elsewhere, or choosing a link leaves the menu in the way.

**Measurement:** Click anchors and read location.hash and getBoundingClientRect().top; at 859/860 read menu-toggle and desktop-nav getClientRects; read aria-expanded, menu visibility and document.activeElement after Escape.  
**Threshold:** All three anchors reach target; 859 collapses / 860 shows desktop nav; hash=#pricing and target top in [-4, 55% of viewport]; Escape requires focus on toggle and menu hidden.  
**Automated check:** `evaluator.mjs rule F1; hooks desktop-nav, menu-toggle, mobile-menu.`  
**Evidence:** F1 metrics in reference-score.json; screenshots/mobile-390-menu-open.png.

### F2 - Billing-period toggle

**Category:** functional  
**Subject:** The three plan cards and the two-state billing control at desktop.

**Action:** Read the initial state, select Annual, then select Monthly; capture prices, billing notes and selected state after each action.

**YES only if all hold**
- Initial state: Monthly is the selected state; all three cards show monthly prices and a monthly billing note.
- Annual state: Annual is selected; all three cards show annual monthly-equivalent prices and a yearly billing note containing the annual total.
- Monthly again: all three prices and the selected states restore exactly.
- Selected state is exposed to assistive technology (aria-pressed on a two-button group, or an equivalent aria-checked radio).

**NO if any hold**
- Initial state is not monthly, any card fails to change, an aria-pressed state is wrong, or returning to Monthly leaves stale prices.

**Measurement:** Click the buttons; read card text and aria-pressed attributes; expected values come from task/input/pricing.json.  
**Threshold:** Monthly $19/$47/$103; Annual $15/$39/$86 with totals $180/$468/$1,032; both directions restore.  
**Automated check:** `evaluator.mjs rule F2; hooks billing-monthly, billing-annual, plan-{starter,studio,shopfront}-price/-note.`  
**Evidence:** screenshots/desktop-1440-pricing-monthly.png and desktop-1440-pricing-annual.png; F2 metrics.

### F3 - Booking validation keeps the form open (empty and invalid email)

**Category:** functional  
**Subject:** Booking dialog submitted empty, then with name/bookshop/doors filled and email set to rowan@example.

**Action:** Open the dialog and submit empty; observe fields aria-invalid and focus; reload, fill valid name, bookshop and 2 doors with email rowan@example, submit and inspect dialog, inline messages, ARIA state, focus and retained values.

**YES only if all hold**
- Empty submit: dialog and form remain visible, no success state, at least two fields are aria-invalid and focus remains in the form (four fields in the reference).
- Invalid-email submit: dialog and form remain visible and no success state is shown.
- Email field has aria-invalid=true and an associated visible inline error explaining the email is invalid.
- Focus moves to the email field.
- Name and email values remain as entered.

**NO if any hold**
- The dialog closes, the success state appears, no inline error is exposed, aria-invalid/focus is wrong, entered values disappear, or the empty submit is accepted.

**Measurement:** React-independent DOM assertions after both submissions; visibility through getClientRects, focus through document.activeElement.  
**Threshold:** Empty: dialog+form visible, success absent, >=2 invalid fields, focus in form. Email: invalid=true, error visible and associated, success absent, focus on email, values retained.  
**Automated check:** `evaluator.mjs rule F3; hooks hero-cta-primary, booking-*, booking-email, booking-submit.`  
**Evidence:** screenshots/desktop-1440-booking-invalid.png; F3 metrics.

### F4 - Valid booking reaches an in-dialog success state

**Category:** functional  
**Subject:** Booking dialog submitted with Rowan Vale / rowan@paperthread.example / Paper & Thread Books / 2 doors.

**Action:** Complete a valid submission, capture success text, count non-test-origin and failed requests, close the success with its button and check focus return.

**YES only if all hold**
- Success state is visible inside the still-open modal; the form is gone.
- Success text echoes 'Rowan', the email and the bookshop.
- The dialog remains aria-modal=true and has a close control.
- No external-origin or failed network request occurs during the flow.
- Closing the success hides the dialog and returns focus to the original hero CTA.

**NO if any hold**
- Success is missing, the form remains, required details are absent, any external/failed request occurs, or closing does not restore focus.

**Measurement:** DOM text/visibility assertions, request interception counters, document.activeElement after close.  
**Threshold:** success=visible, dialog=open, form=hidden, external=0, failed=0, focus returned.  
**Automated check:** `evaluator.mjs rule F4; hooks hero-cta-primary, booking-success, booking-success-close.`  
**Evidence:** screenshots/desktop-1440-booking-success.png; F4 metrics.

### F5 - Keyboard-operable FAQ

**Category:** functional  
**Subject:** The five FAQ buttons at desktop with all answers initially closed.

**Action:** Focus question 0 and press Enter, then Space; focus question 1 and press Space, then Enter. Inspect aria-expanded, panel visibility, aria-controls and focus after each key.

**YES only if all hold**
- All five questions exist and all answers start closed (aria-expanded=false and panel not visible).
- Enter or Space toggles aria-expanded and matching panel visibility on the tested questions.
- Focus stays on the question button through every toggle.
- aria-controls equals the panel id.

**NO if any hold**
- Any key fails to toggle, a panel and its aria state disagree, focus leaves the button, or aria-controls is missing/mismatched.

**Measurement:** Playwright keyboard.press(Enter/Space); read aria-expanded, hidden state or getClientRects visibility, activeElement and ids; count all five question buttons.  
**Threshold:** 5 questions, all closed initially; toggles succeed; aria-controls matches; focus never leaves the button.  
**Automated check:** `evaluator.mjs rule F5; hooks faq-question-0/1, faq-panel-0/1.`  
**Evidence:** screenshots/desktop-1440-faq-open.png; F5 metrics.

### Q1 - Price values and annual arithmetic

**Category:** quantitative  
**Subject:** Pricing data plus the rendered three cards in both billing states.

**Action:** Compare monthly prices, annual prices and yearly totals with task/input/pricing.json; recompute each annualTotal as annual*12.

**YES only if all hold**
- Starter monthly , annual , yearly ; Studio //; Shopfront //,032 as displayed (numeric comparison ignoring thousands separators).
- For every plan annualTotal = annual x 12, monthly > annual > 0.
- Each annual card displays its annual total in its billing note.

**NO if any hold**
- Any displayed price/total differs, the arithmetic fails, or the annual total is not shown.

**Measurement:** Normalise card text and compare to the canonical JSON; arithmetic checked independently of the UI.  
**Threshold:** 19/15/180, 47/39/468, 103/86/1032; annualTotal=annual*12 exactly.  
**Automated check:** `evaluator.mjs rule Q1; same hooks as F2; task/input/pricing.json.`  
**Evidence:** screenshots/desktop-1440-pricing-annual.png; Q1 metrics in reference-score.json.

### Q2 - Overflow, touch targets and text contrast

**Category:** quantitative  
**Subject:** 1440x900 and 390x844 pages, including mobile menu-open and dialog-open states.

**Action:** Measure document scrollWidth; enumerate visible a[href], button, input, select, textarea and role=button rectangles on mobile in three states; compute contrast for seven sampled text/background pairs.

**YES only if all hold**
- scrollWidth <= viewport width + 1px at both 1440 and 390.
- Every enumerated visible mobile control in menu-closed, menu-open and dialog-open states is at least 44x44px.
- All seven sampled pairs meet 4.5:1 contrast.

**NO if any hold**
- Any horizontal overflow, any visible mobile control under 44px in either dimension, or any sampled pair below 4.5:1.

**Measurement:** scrollWidth vs innerWidth; getBoundingClientRect of visible controls; alpha-composited effective background and WCAG relative luminance for samples (hero-lede, hero-eyebrow, primary-cta, featured-plan-note, starter-plan-note, footer-fine, story-quote).  
**Threshold:** overflow=0 at both widths; min control >=44x44; min contrast >=4.5:1.  
**Automated check:** `evaluator.mjs rule Q2; hooks listed in rubric/checks/hooks.md.`  
**Evidence:** Q2 metrics in reference-score.json; mobile screenshots and full-page capture.

### Q3 - Clean runtime with no external requests

**Category:** quantitative  
**Subject:** Desktop and mobile journeys covering navigation, pricing, FAQ, menu and dialog.

**Action:** Collect pageerror, console error, requestfailed and non-test-origin request events; assert the rendered app has content.

**YES only if all hold**
- At both viewports the page is ready, has a rendered app with visible body text of at least 1000 characters.
- At both viewports: uncaught page errors=0, console errors=0, failed requests=0, non-test-origin requests=0.
- Local HTML/CSS/JS/SVG asset requests succeed and no runtime API call is needed.

**NO if any hold**
- Any error/failure/external request is observed at either viewport, or the app renders no substantive content.

**Measurement:** Playwright page events and request interception at an isolated test origin; counters recorded across a scripted journey.  
**Threshold:** All six error/request counters exactly 0; body text >1000 characters at both viewports.  
**Automated check:** `evaluator.mjs rule Q3; hooks/browser journey defined in the evaluator.`  
**Evidence:** Q3 metrics in reference-score.json.

## Reference and negative controls

The reference scores **12/12**; its full per-rule metrics and screenshot list are in [reference-score.json](evidence/reference-score.json). 4 source-level mutants test that the rubric can say **no** for the right reason:

| Mutant | Real defect | Expected NO rules | Observed NO rules |
|---|---|---|---|
| wrong-price | Annual prices and totals do not match the supplied pricing data | F2, Q1 | F2, Q1 |
| mobile-overflow | Mobile hero is forced wider than the viewport | V3, Q2 | V3, Q2 |
| invalid-email-accepted | Email validation accepts a value without a dot-separated suffix | F3 | F3 |
| missing-hero-panel | The original hero product panel and bookcase art are hidden | V1, V2 | V1, V2 |

Mutant builds happen in a temporary copy of the reference source; the manifest records every edit, and no screenshot or report is hand-edited. See `evidence/mutant-scores.json` for the final observed list.

## Evidence map

- `evidence/reference-score.json` - full 12-rule JSON for the reference (metrics, thresholds, screenshot order).
- `evidence/mutant-scores.json` and `evidence/mutant-scores/<id>.json` - negative-control results.
- `evidence/screenshots/` - 13 state screenshots; names and descriptions are also in the score JSON and in `../../docs/evidence/ac-states.log`.
- `evidence/packet.json` - four-part packet and data-consistency check.
- `../provenance/license-report.json` - attribution and manifest verification.
- `../../docs/evidence/clean-run.log` - clean-environment install/build/test transcript.
- `../../provenance/manifest.sha256` - SHA-256 of task inputs and reference source.

## Limits and honest boundaries

- Aesthetic judgement is not the pass criterion. The rubric checks concrete visual conditions (composition, palette roles, type roles, original vector motif, reflow, overlays). Taste and craft still need human review; this rubric does not claim to measure them exhaustively.
- The included evaluator uses the hooks in checks/hooks.md rather than a general computer-vision parser. The rule text is implementation-neutral (v1.1); the bundled harness is for the reference and mutants. A grader applying the rules to a different implementation maps equivalent accessible elements.
- The reference is a static front end. No payment, email, account, analytics or calendar service exists; success is deliberately a local demonstration and the page says so.
- Test results in this packet come from a real Edge/Chromium run on the delivery machine, not from a cloud CI service. The clean-run log records the exact environment and exit codes.
- This rubric text does not score narrative aesthetic quality or exact marketing wording beyond the quoted facts in the brief and inputs.

