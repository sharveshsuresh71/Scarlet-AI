# SCARLET AI — implementation status

## Implemented in this archive
- Existing SCARLET 3D landing experience retained.
- Responsive investigation console with animated VOID DNA visual.
- Expanded local pattern taxonomy and evidence excerpts.
- Structural checks over supplied HTML for consent choice-set imbalance, hidden refusal controls, and preselected optional consent.
- Confidence, severity, recommendations, heuristic trust indicator and five sub-scores.
- Optional AI backend integration with timeout, retry and content-sensitive local cache.
- Browser-local history, trend view and comparison.
- JSON/CSV export and print-to-PDF.
- VOID evidence-aware assistant actions.
- Cinema Lab: three-scene 24 FPS storyboard, colour scripts, aspect options, JSON render manifest and Markdown shot sheets.
- Integrated local cinematic renderer source and upstream license notices.

## Fixed and added in v1.1
- Fixed consent accept-button regex that matched any use of the words allow/agree/enable.
- Structural checks now run outside the browser (previously untestable).
- Added accessibility checks: alt text, accessible names, form labels, WCAG contrast, tiny text, reading level.
- Test script now runs only the scanner suite (the cinematic engine tests need Playwright).
- Added vercel.json and DEPLOY.md with a deployment diagram.

## Not included / still requires engineering
- Live crawling and isolated browser journey execution are not provided by the static frontend.
- No backend, authentication, cloud database, team workspace or browser extension is included.
- VOID is a local rule-based assistant companion, not an autonomous model agent.
- Visual style checks use pasted markup and simple inline-style heuristics, not screenshot-based CV.
- MP4 rendering requires local Node.js dependencies, Chromium and FFmpeg; the Cinema Lab browser preview is not itself a rendered MP4.

## Recommended next work
1. Build a hardened isolated crawler with SSRF protections, redirect/DNS revalidation, private IP blocking, request budgets and browser cleanup.
2. Capture full consent/signup/checkout/cancellation journeys with reproducible screenshots and DOM snapshots.
3. Add screenshot-based visual prominence and contrast comparisons.
4. Add authenticated storage only when a deployment architecture is selected.
5. Connect VOID to real backend tools with action permissions and audit logs.
6. Benchmark detection precision/recall against labelled deceptive and legitimate flows.
