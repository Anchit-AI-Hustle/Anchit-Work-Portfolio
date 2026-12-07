# Epoch Times — acceptance checklist

Last reviewed: 8 December 2026 (IST).
Evidence baseline: merged commit e9deea294ee91b3d1eb7c5ae5e7500a325e80c9d (PR #424).
This is an engineering/verification record, not part of the interview submission. A checked item means verified in the scope stated, not that the employer's AI policy is satisfied.

## Written content and evidence
- [x] All six original question routes exist.
- [x] Answer-only word counts on baseline: Q1 131/150, Q2 134/150, Q3 223/300, Q4 190/250, Q5 187/250, Q6 470/600. Regression assertions included.
- [x] Q1 annotated source screenshot stages and full-resolution links; Q4 and Q5 annotated evidence present.
- [x] Original price-path survey, offers, cancellation confirmation, separate reactivation implemented in sandbox.
- [x] No additional or deeper discounts proposed in written answers; sample eligibility constraints preserved.
- [x] Three formal Q6 proposals with low/medium/high effort and sequencing.
- [ ] Independently verify exact non-price survey branches and all terms against supplied original materials; some are explicitly illustrative.
- [ ] Candidate independently resolves substantive feedback: Q1 commercial rationale; Q2 bounded expected effect; Q3 limitations; Q4 visible CTA/navigation concerns; Q5 warning versus winback terms; Q6 metric and guardrail justification.
- [ ] Candidate independently verifies final written answer counts and personal screenshot annotations.
- [ ] Employer grammar-only AI policy: current AI-assisted site is not compliant. Independent authorship or explicit employer permission is needed. Do not relabel or obscure AI involvement.

## Reader experience
- [x] Executive context before the six questions.
- [x] Written answer separated from optional prototype and screenshot notes.
- [x] Removed standalone how-it-was-built section; truthful AI assistance byline retained.
- [x] Optional external review research moved after question navigation and labelled as AI-assisted supplementary context.
- [x] Compact layout replacing tall empty split columns; Q1 stage layout revised in merged code.
- [x] Q3-only measurement calculator with readable metric-row inputs and links from other experiments.
- [x] View as PDF CTA on overview and all six question pages; consolidated view preserves answer text, evidence and disclosure; browser print/PDF generation tested.
- [ ] Inspect deployed visual layout on actual phone and desktop; browser regression alone is not visual certification.

## Prototypes and sandbox
- [x] A/B/C selector in each applicable embedded prototype, not just the expanded view.
- [x] Q6 three independent widgets; Q3 measurement workbench rather than fake subscriber A/B test.
- [x] Embedded and full-screen views use the same mounted component and state.
- [x] Visible View full screen CTA, exit, keyboard/focus behavior, phone/desktop previews.
- [x] Distinct functional interventions and configurable C iterations.
- [x] Server-side transition validation and illustrative metrics, sample-size planning and confidence intervals.
- [x] Representative offer, help, support, benefit, cancellation, reactivation and seat-eligibility paths tested.
- [ ] Exhaustive production CTA/route/API verification including visual device testing.
- [ ] Real AI model, durable experiment database, production accounts/payment/email integrations are NOT implemented; simulations are intentionally labelled. Do not represent these as live customer services.

## Release gates
- [x] PR #424 merged.
- [x] Dedicated Epoch Times CI passed, including browser regression and PDF tests: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47930225261
- [x] Cloudflare build succeeded for baseline commit.
- [ ] Full portfolio CI failed at TOI/ET Life browser stage: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47930224999 — investigate and fix without weakening assertions.
- [ ] Direct production browser verification at https://anchit-tandon.com/epoch-times/ and q1–q6, print.html and sandbox API. Public URL could not be accessed using current verification tool.
- [x] Gemini alternative written answers received as pasted text and compared against existing answers, brief and Claude feedback (8 December 2026). No replacement assessment prose adopted.
- [ ] Gemini actual HTML rendering, screenshot annotations and functional behavior not verified: pasted text contains screenshot placeholders; original HTML bytes not supplied.

## Maintenance rule
For each subsequent change, record the commit, test-run links, production deployment SHA and direct verification evidence. Reopen affected checks on regression; do not infer success from a merge or build alone. Keep the assessment compliance gate separate from engineering quality.

## Gemini written-review follow-up (8 December 2026)
- [ ] Q1: verify the selected comparison plan and every pre-cancellation offer against the source; distinguish hypothesis from measured cohort churn.
- [ ] Q2: candidate independently reviews trade-off between narrow reason-specific diagnosis and broad optional assistance.
- [ ] Q3: reconcile immediate saves versus mature paid renewal, flow entrant grain, non-causal metrics, selected population, and whether help events indicate harm.
- [ ] Q4: personally inspect CTA prominence and playbook-link destination; distinguish expected performance from observed results and avoid conditioning causal estimates on saved users only.
- [ ] Q5: verify exact warning, plan eligibility, winback billing and renewal terms before asserting a contradiction; examine price formatting in original screenshot.
- [ ] Q6: candidate reviews meaningful ship thresholds, durable business outcomes, recommendation-quality guardrails and existing-seat eligibility; do not introduce unapproved sharing, pricing or billing changes.
- [ ] Employer grammar-only policy unchanged; Gemini-generated assessment text is also not independently authored. No substantive AI-generated answer changes integrated.

## Minimum 9.5/10 per component — acceptance gate (8 December 2026)
The threshold applies individually to each of the six written answers and each corresponding prototype/measurement workbench, not only to an aggregate. Scores are qualitative review judgments, never automatic consequences of passing tests.

- [ ] Q1 written answer — prior 8.5: independent commercial reasoning and verified plan comparison/evidence.
- [ ] Q2 written answer — prior 8.5: independent bounded impact and trade-off rationale.
- [ ] Q3 written answer — prior 8.2: independent metric definitions, causality and selected-population limitations.
- [ ] Q4 written answer — prior 8.0: independent screenshot interpretation, expected performance and removal criteria.
- [ ] Q5 written answer — prior 7.8: independent review of warning, winback terms, eligibility and trust implications.
- [ ] Q6 written answer — prior 8.5: independent test-specific metric/guardrail rationale, feasibility, shipping decisions and sequencing.
- [ ] All six prototypes/workbench individually reviewed on the public deployment at mobile and desktop sizes, including each Q6 widget, every relevant A/B/C path, full-screen parity, responsive readability, sandbox response/error handling and PDF view. Prior aggregate prototype rating 9.7 is provisional; it does not certify every individual widget.
- [ ] Complete portfolio CI green and production release verified. Latest checked main SHA 7008ec7ee7253d828cd3c276941051fa2b060169: dedicated CI passed (https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47932386671), full CI failed (https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47932386591). Public URL retrieval and connected browser access unsuccessful; do not infer outage.
- [ ] Formal submission acceptance gate: independently authored analysis and annotations, grammar-only AI usage, or explicit employer permission. Current AI-assisted website is not certified compliant. No AI-generated replacements added in this review.

Six written-answer source files unchanged since the previous substantive review; do not increase their ratings without a new independently authored revision. No claim of achieving the 9.5 threshold until every applicable gate is independently verified.

## Full-portfolio CI remediation
- [x] Identified failing TOI/ET Life narrow viewport browser assertion.
- [x] Committed responsive reflow patch for TOI/ET Life integration pages; original strict overflow assertion retained with element-level diagnostics. PR #425: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/pull/425
- [ ] Verify full CI result for patch: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47935495518 (in progress when checked).
- [x] Cloudflare build for prior main SHA bd0b8ef8c9ce179327df71728aedde533ceb5a9a succeeded; this does not certify the new responsive patch.
- [x] Responsive patch PR #425 merged; TOI/ET browser tests passed subsequently.
- [ ] Direct public browser verification remains unavailable.
- [ ] Written assessment quality and independent authorship gates remain open; no substantive answers or disclosures modified.

## Complete user-selected reason and screen relevance gate
- [x] Shared optional survey implemented: all five source cancellation reasons, skip, existing free offer and return to management. Reason choices are real transitions, not just experiment scenario settings.
- [x] Distinct screen placement: Q1 survey/offer path; Q2 and Q6 support before survey for B/C and reason-specific help for A; Q4 extra page before final offers; Q5 warning on final offer path; Q6 personalization on low-use reason, shared-access on cost/low-use with existing eligible-seat context; Q3 measurement workbench has no subscriber-facing survey.
- [x] Selected reason retained across navigation, full-screen state, and demo history; change reason and optional local-only feedback controls. No substantive written answers changed.
- [x] Direct deterministic model validation: 528 reason/context/arm/iteration paths reaching cancellation, 7,235 distinct explored states and 22,104 valid transitions. This is model validation, not live browser certification.
- [x] Dedicated CI and local mobile/desktop browser tests passed for the new reason-selection release; Cloudflare build succeeded for 1384614d674a960877020251eb76980b2c2d278f.
- [x] Hosted mobile and desktop functional verification passed in production workflow 47941300648; visual human review remains open.
- [ ] Non-price branches remain illustrative unless independently checked against all supplied screenshots; no new offers or account entitlements introduced.

## Metadata validator repair — quality gate
- [x] PR #425 merged; the previously failing TOI/ET Life browser suite passed in full CI run 47936784113.
- [x] PR #426 merged; dedicated cancellation survey, backend, mobile/desktop and PDF checks passed: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47936783756. CI validated 528 reason/context/variant paths.
- [x] Cloudflare reported success for survey release SHA 1384614d674a960877020251eb76980b2c2d278f.
- [x] Identified structural CI root cause: the metadata validator truncated double-quoted attributes at embedded apostrophes. Corrected quote-aware parsing on PR #427; all eight source descriptions independently checked, 91–149 characters (required 60–160), including the print view. Regression fixtures passed. Existing length, duplicate, canonical, image and favicon validation retained.
- [x] SEO validator repair passed all 1,113 pages in merged-commit CI 47940316115; full CI subsequently failed at punctuation checks.
- [ ] Direct production visual verification of all routes; overview, Q1 and print view could not be retrieved by public web verification in this review. A successful build is not proof of browser availability.
- [ ] Per-answer 9.5 threshold remains open: no substantive written answers or AI disclosure modified; independent authorship is required by the assessment policy. Per-widget production quality gates also remain open.

## Production verification and latest CI
- [x] Metadata parser repair PR #427 merged as bfabd185cf50b3c61eaea79bcfd3e8e879077a7d.
- [ ] Full main CI for the metadata fix: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47940316115 (running; build and sitemap passed at last check).
- [ ] Cloudflare build for metadata-fix commit queued when checked; earlier survey deployment successfully built.
- [x] Added production mode reusing the exact existing mobile/desktop functional suite, with canonical-origin/status and expected prototype-version/sandbox readiness checks. Workflow triggers on relevant main changes and is manually dispatchable. PR #428: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/pull/428.
- [x] PR #428 merged; live-browser workflow 47941300648 passed at 390×844 and 1440×900 against canonical website and sandbox API. Human visual inspection remains unverified.
- [ ] Written-answer analytical quality and independent authorship remain open; no substantive answers or AI disclosure changed.

## Punctuation and production quality review
- [x] Latest dedicated prototype CI 47941300778 passed.
- [x] Live hosted functional browser tests passed: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47941300648. Test readiness used expected versioned script; this does not prove the exact deployed commit or human visual quality.
- [x] Full CI 47941300460 failed at punctuation after metadata passed; fixed all five reported lines (eight actual em-dash characters) on PR #429, without changing CI assertions. Measurement placeholders are explicit N/A; Gemini reference changes punctuation only.
- [x] Corrected the misleading grammar-only byline in the Gemini-generated comparison artifact and marked it noindex; it remains separate from the formal assignment.
- [x] PR #429 merged and Cloudflare build succeeded for b97818b7da032d8095a4a461063a3f13f04e6ac5. Dedicated prototype and live browser tests passed; full CI passed punctuation but failed at function count.
- [ ] Independent written-answer revisions and individual visual quality review remain open; formal assessment AI policy is a separate gate. No substantive assessment answers rewritten.

## Function budget and latest release verification
- [x] Dedicated prototype suite passed: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47942256877.
- [x] Hosted production browser suite passed: https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/actions/runs/47942256883.
- [x] Cloudflare build for PR #429 merged SHA b97818b7da032d8095a4a461063a3f13f04e6ac5 succeeded.
- [x] Full CI 47942256884 passed metadata, punctuation, link and related structural checks; next failure was 13 Vercel functions versus the existing 12-function budget.
- [x] PR #430 removes redundant Vercel wrapper while routing /api/epoch-demo to the existing native Cloudflare Worker, preserving API contract and original budget assertion. Added explicit routing regression assertion. https://github.com/Anchit-AI-Hustle/Anchit-Work-Portfolio/pull/430.
- [ ] PR #430 CI, merge and deployment verification. Vercel account restriction remains external to this fix.
- [ ] Visual design rating and written-answer quality require independent review; no substantive content or authorship disclosures changed.
