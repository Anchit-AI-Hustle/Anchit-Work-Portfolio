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
