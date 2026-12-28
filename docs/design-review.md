# Independent design review — record, findings and disposition

## What was done

An independent reviewer context (subagent name `delivery-8316/design-reviewer`) was asked to review only the candidate-facing brief, the task inputs, and the rubric/rule text from an independent evaluator's point of view **without** reading the reference implementation source, the reference site screenshots or the internal delivery notes. It was read-only. Its full report is kept outside the public repository at `delivery/work/8316/independent-review.md`.

The report is an **AI, independent-context review** — not an external human expert review, not a legal opinion and not an accessibility audit. It did not execute builds or tests. It did see the summary numbers (12/12, 4/4 mutants) after forming its judgements.

## Findings raised (summary)

| ID | Severity | Finding |
| --- | --- | --- |
| P0-1 | Blocking | Rule text and the bundled harness described reference-only structures (CSS variable names, specific SVG data attributes, #root, aria-pressed, role=region, #pricing, select) as pass conditions, while the brief said framework is free. |
| P1-1 | Important | Coverage gaps: FAQ all five/closed, other required-field branches, every primary CTA, Enter submit not checked. |
| P1-2 | Important | Static content/disclosure/accessibility requirements in the brief had no rule contact. |
| P1-3 | Important | Several numeric thresholds appeared only in the evaluator, not in candidate-visible inputs. |
| P1-4 | Important | Q2 sampling roles and "hit area" definition were not unambiguous for alternative designs. |
| P1-5 | Important | Some checks used exact wording or formatting ($1,032, "year", "valid email") instead of numeric/semantic comparisons. |
| P1-6 | Important | F1 did not test the 860px breakpoint boundary or the desk/questions anchors. |
| P2-1..5 | Suggestion | Pricing "save up to 20%" math, details drift, missing docs, wording drift, only 4 mutants covering 7 rules. |

## Changes made in response (rule text v1.1)

1. **Thresholds published.** `task/brief.md` gained the section "Verification thresholds and reviewer checks"; `task/input/brand-tokens.json` gained a `verificationThresholds` block. These are now candidate-visible, so no hidden magic number remains (V1/V2/V3/V4/Q2/Q3 thresholds).
2. **V2 rewritten to computed/rendered values.** It now checks nine rendered colour roles (body paper, headline ink, italic accent vermilion, eyebrow mustard, price card raised paper, lede soft ink, feature rule, story band ink, closing panel mustard), font family/size and an original book-themed illustration; it no longer requires CSS variable names or a specific SVG attribute.
3. **F2/F5 text neutralised.** Selected state may be aria-pressed on a two-button group or an equivalent aria-checked radio; FAQ no longer requires role=region as a pass condition; all five questions must exist and start closed.
4. **F1 strengthened.** Desktop now visits desk, pricing and questions anchors; 859px must collapse the nav and show the menu toggle, 860px must show the desktop nav and hide the toggle (CSS breakpoint moved from 860 to 859 to match the "under 860px" wording).
5. **F3 strengthened.** Empty-submit branch: four fields become aria-invalid, form stays open, focus stays in the form. Invalid-email branch still required. The error wording requirement in rule text is now "associated visible inline error explaining the email is invalid" rather than an exact phrase.
6. **Q2 contrast now checks both viewports (14 samples)**, and the "hit area" definition is published in the brief. **Q3 wording** uses "rendered app with visible body text" rather than "#root".
7. **Wording fixes:** "save up to 20%" changed to "save up to 21%" in pricing.json and the App label (Starter 19→15 is 21.05%).
8. **Rubric.md is generated from rubric.json** by `scripts/build_rubric_md.mjs` so prose and machine-readable text cannot drift. A v1.1 note records that the rule text is implementation-neutral and the bundled evaluator is the reference-conformance harness (uses `checks/hooks.md`).

## What was NOT changed and stays as an honest boundary

- The bundled `rubric/checks/evaluator.mjs` still reads the stable hooks listed in `rubric/checks/hooks.md`: it is a conformance harness for the reference and mutants, not a general vision grader. Applying the rule conditions to a different implementation requires mapping its equivalent accessible elements to the same conditions (documented in rubric.md, rubric.json automation note and hooks.md). This was always the stated design; v1.1 makes the rule text itself neutral.
- The rubric does not judge aesthetic taste or exact marketing wording beyond facts quoted in the brief.
- The design review is a single-pass AI independent-context review, not a second human expert sign-off.
- Recommendations left as advice (P2-2 additional layout role checks beyond the nine role colours; P2-5 five extra mutants) were not adopted in this version: the four mutants cover V1/V2/V3/F2/F3/Q1/Q2 and the rest are exercised only by the 12/12 reference baseline. This is disclosed in rubric.md's negative-control table (hyphen = no mutant).
- The reviewer noted missing docs/ files at the time of its snapshot; those were created after the review (clean-run.log, ac-states.log, design-review.md, clean-run transcript). See docs/evidence/.

## Reviewer's closing judgement (before fixes)

"不是不可解；当前版本应退回修改评分规则与覆盖，而非退回题目。若允许按上述修订，可交付。" After the changes above the rule text was re-verified: reference 12/12 and mutants 4/4 behave as expected.
