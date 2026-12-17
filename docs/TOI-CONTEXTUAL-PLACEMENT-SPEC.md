# TOI contextual placement and display inventory specification

**Status:** Implemented in the TOI Life integration prototype; production publisher integration remains gated on TOI approvals and first-party systems.  
**Last updated:** 18 December 2026

## 1. Product decision

The product should help a reader take a useful next step without interrupting the news task. Use two native placements:

1. **Native in-feed card:** one compact card after the first directly matched story on a feed page.
2. **Article-end utility:** a deeper optional task after the article body.

These are editorial/product placements. They are **not display ads** and must not displace paid ad impressions.

## 2. Direct article allowlist

The prototype uses explicit publisher article IDs, not keyword-only or inferred-interest targeting.

| Article ID | Reader task | Product | Placement intent |
|---|---|---|---|
| `128471865` | Coordinate a long-distance family-care check-in | Parwah | Family task/check-in |
| `136368680` | Create a calmer evening routine | LoosenUp | Optional wind-down |
| `135926373` | Take a short break during study/revision | LoosenUp | Study break |
| `133972910` | Pause before the next focus task | LoosenUp | Focus reset |

The same story is not promoted again in the same session, even if it appears in multiple sections.

### Explicit exclusions

- Government healthcare scheme coverage and provider/service listings.
- Anxiety, diagnosis, symptoms, treatment, crisis and other sensitive health coverage.
- Active emergencies, breaking coverage, graphic violence and suicide coverage.
- Politics, markets, routine scores, product launches and unrelated stories.
- Generic family, parenting, leave-planning or lifestyle stories without a direct reader task.

Examples in the current editorial snapshot that remain excluded include article IDs `136432485` (government doorstep-health scheme), `136212381` (eldercare provider services) and `136395329` (anxiety coverage).

## 3. Frequency, dismissal and placement rules

- Maximum **one native in-feed card per feed page**.
- Maximum **two contextual impressions per browser session** across feed and article placements.
- Do not repeat the same story/product pairing in the same session.
- A dismissed placement stays dismissed for the session.
- The reader can dismiss the card; no forced interstitial or sticky overlay.
- The baseline query mode suppresses proposed placements for comparison.
- The prototype's `replay=1` parameter resets local demo events and impression caps for repeatable demonstrations.
- The article-end utility appears after the article body, not before or inside the reading flow.
- The feed card is inserted only after a story that matches the explicit article-ID allowlist.

## 4. Display inventory policy

The dimensions below are TIL standard digital formats reviewed for the proposal. They are **not proof that each slot is live on every TOI web, mobile-web or app template**. TOI Ad Ops must confirm actual slot availability, sold demand, fill, viewability and eCPM.

| Format | Standard size | Treatment |
|---|---:|---|
| MREC | 320 × 250 | Paid demand first. A clearly labelled TOI house creative may be used only when unfilled and approved by Ad Ops. |
| Top banner | 320 × 50 | Protect sold paid inventory; no interactive product widget inside the ad slot. |
| Bottom overlay | 320 × 50 | Avoid in the pilot. Any later test needs explicit dismissal, strict frequency caps and complaint guardrails. |
| Leaderboard | 728 × 90 | Protect sold paid inventory. |
| Billboard | 980 × 200 | Protect premium paid inventory. |
| Tower | 300 × 600 | Protect paid inventory; do not turn it into an oversized product widget. |
| Skin | 1600 × 1050 | Protect premium paid inventory. |

Newsletter formats are intentionally excluded because the reviewed newsletter dimensions were identified as ET-only, not TOI inventory.

### Correct distinction

- **Display ad:** paid visual inventory sold through the publisher's ad stack.
- **Native product utility:** publisher-controlled card that helps a reader complete a relevant task.
- **House creative:** publisher-owned promotion used only in an unfilled/approved slot and clearly distinguished from paid demand.

Do not substitute a native product card for a sold display impression. Do not assume that an MREC is available just because the format exists in the TIL inventory standard.

## 5. Page-level pilot priorities

These are **contextual pilot surfaces**, not a verified ranking of TOI's highest-pageview templates:

1. Homepage: one native feed card only after a directly matched story appears; no generic hero or welcome banner.
2. Parenting: Parwah only after explicit long-distance family-care planning content.
3. Health+: LoosenUp only after approved sleep/focus content; suppress sensitive health stories.
4. Life & Style: use only the approved sleep/focus article IDs, not the whole section.
5. Education: LoosenUp study break after the approved study-technique story.
6. City: no generic local-care pitch or unverified local-provider claim; require a directly matched and editor-approved story.

Public SEO rankings, public Most Read pages and third-party traffic estimates are discovery signals. They do not establish first-party pageviews by TOI template. Before ranking pages for scale, obtain:
- TOI GA4/Adobe or Chartbeat/Parse.ly pageviews, engaged sessions, scroll depth and article completion by template and article.
- Google Search Console clicks/impressions for organic search demand (kept distinct from pageviews).
- Google Ad Manager impressions, viewability, fill, eCPM and revenue by slot/template.
- Subscription starts, contribution, renewals and cancellations by eligible cohort.

## 6. Measurement contract

The prototype records local session events only:

- `impression`: the eligible card was rendered.
- `viewable`: at least 50% of the card remained visible for one second (IntersectionObserver).
- `open`: the reader opened the relevant product action.
- `dismiss`: the reader dismissed the card.
- `care_plan_saved`, `inline_break_complete`, `complete`: local demo action-completion events.

The prototype does **not** send these events to TOI analytics. Production instrumentation must use TOI-approved consent and analytics adapters, aggregate events, and must not transmit private family, medical, mood or journal content.

### Pilot KPIs

- Eligible story/page views and rendered impressions.
- Viewability and interaction rate.
- Completed useful actions, not just clicks.
- D7/D30 repeat use and product retention.
- Article completion, recirculation and pages/session.
- Ad fill, viewability, eCPM and ad revenue per 1,000 sessions.
- Subscription contribution, renewal and cancellation.
- Core Web Vitals (LCP, INP, CLS), dismissals and reader complaints.

**Net value** = incremental subscription contribution + retention contribution − displaced ad revenue − incremental operating cost.

Run a randomised holdout and keep Parwah and LoosenUp cohorts separate. Scale only when useful-action completion and repeat utility improve without harming reading quality, trust or net advertising contribution.

## 7. Production integration gates

The repository change is a working prototype implementation, not a live TOI publisher deployment. Before production:
1. TOI Editorial approves the article-ID allowlist and exclusion policy.
2. TOI Ad Ops confirms live slots, sold commitments, house inventory and the economics of any MREC fallback.
3. TOI Analytics wires the consented event contract and provides first-party pageview/slot data.
4. Product Engineering connects real Parwah/LoosenUp actions, identity/consent, return-to-article routing and backend delivery.
5. QA validates desktop, mobile web and native app placements, including Core Web Vitals and ad revenue protection.

The current prototype stores demo events and care-plan state locally in the browser. It does not claim live TOI analytics, ad-server integration, publisher SSO or production delivery.
