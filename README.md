# SCARLET AI — upgraded investigation + cinematic studio

SCARLET AI keeps its existing landing-page identity and adds an evidence-led investigation workspace, the VOID intelligence companion, and a cinematic evidence-storyboard workflow.

## Run the web app

Use Node.js 20+ or Python 3.10+ to serve the static frontend:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/out/`.

- `index.html` — original SCARLET 3D landing experience, retained and linked to the new tools.
- `analyze.html` — local investigation, optional AI backend, DOM choice-set checks, evidence report, local history, exports and VOID.
- `cinema.html` — creates a three-scene, 24-second cinematic evidence storyboard from the latest investigation or imported JSON.

## Investigation workflow

1. Open **Investigate**.
2. Enter a target URL for report context.
3. Paste the visible text or sanitized HTML from the exact consent, signup, checkout or cancellation state.
4. Run local analysis. Optionally configure a trusted SCARLET API at `/api/v1/analyze`.
5. Review the evidence excerpt, heuristic confidence, severity, recommendation and limitations.
6. Use VOID to explain the current evidence, propose ethical redesigns or prepare a manual verification checklist.
7. Export JSON/CSV or print the report to PDF.
8. Re-run a site later and compare the current signals with previous browser-local history.

**Important:** a URL alone is not fetched by the local frontend. The static scanner inspects only the content supplied by the user. Live URL fetching requires a separately deployed backend with SSRF protections, redirect revalidation, private-network blocking, timeouts, rate limits and isolated browser execution. No backend is included in this ZIP.

## Cinematic evidence studio

The Cinema Lab uses the included deterministic HTML scene-planning engine to turn the latest report into:
- three consecutive scenes (establish, reveal, ethical resolution);
- a 24 FPS shot plan with fixed timing and a single action-focused shot per scene;
- one of four closed colour scripts;
- 16:9 or 9:16 composition guidance;
- a downloadable JSON render manifest and Markdown shot sheets.

The browser preview is an illustrative storyboard, not an MP4 render. The complete local rendering pipeline is included separately under `cinematic-engine/`.

The SCARLET investigation template now generates three distinct visual compositions rather than reusing one generic SVG:
- **Field investigation:** rain-soaked city, crimson storefront, investigator silhouette and cinematic parallax.
- **Evidence lab:** forensic comparison panels, a central animated DNA helix and a scanning evidence beam.
- **Ethical resolution:** a redesigned consent panel with clearly visible, balanced choices and a calm teal visual language.

Each composition keeps the renderer's `data-composition-id`, dimensions, duration and `window.__timelines["film"]` contract. The scene markup is generated locally and does not depend on remote image assets.

### Render an MP4 locally

Requirements: Node.js 20+, FFmpeg and ffprobe on PATH, and Playwright Chromium.

```bash
npm install
npx playwright install chromium
npm test
npm run cinema:full
```

The example output is `build/scarlet-final/scarlet-investigation.mp4`.

To render a manifest exported from the Cinema Lab:

```bash
node cinematic-engine/harness/film-cli.mjs path/to/scarlet-cinematic-manifest.json build/scarlet-film
node cinematic-engine/harness/preview-film.mjs path/to/scarlet-cinematic-manifest.json build/scarlet-film-preview
node cinematic-engine/harness/render-film.mjs build/scarlet-film-preview/timeline.json build/scarlet-film-preview build/scarlet-film-rendered
node cinematic-engine/harness/assemble-film.mjs build/scarlet-film-preview/timeline.json build/scarlet-film-rendered build/scarlet-film-final.mp4
```

Rendering generated HTML is powerful and should only be done with trusted local scene files. The upstream renderer documentation records known limitations, including no audio mixing and no untrusted-HTML sandbox.

## Current feature inventory

- Existing SCARLET 3D landing page retained.
- Expanded local dark-pattern text taxonomy.
- Structural inspection of supplied HTML: buttons/links, hidden refusal controls, checked optional consent, and accept/reject choice-set imbalance (fixed in v1.1 to match only real consent controls).
- Accessibility checks (v1.1): images without alt, controls without accessible names, form fields without labels, WCAG 2.x contrast ratio for inline colours, tiny interactive text, and a Flesch-Kincaid reading-level check on visible text.
- Scanner runs in browsers and Node, so structural checks are covered by the automated test suite (16 tests).
- Five heuristic sub-scores and confidence/evidence annotations.
- Optional SCARLET AI API integration with timeout, retry and content-sensitive cache.
- Browser-local scan history and trend chart.
- Compare scans, export JSON, export findings CSV, print/save PDF.
- VOID DNA-inspired assistant panel with evidence-aware explanations, ethical redesign guidance and verification checklist.
- Cinema Lab storyboard, shot-sheet compilation, JSON manifest and Markdown export.
- Included CLI rendering pipeline for local MP4 generation.

## Deployment

See `DEPLOY.md` for the deployment diagram and steps. `vercel.json` publishes `out/` as a static site with security headers.

## Honest limitations

- Heuristic scores are not legal ratings or proof of intent.
- Pasted static HTML does not reproduce real browser journeys, network responses, session state or computed visual layout.
- Basic inline-style checks are not a full visual-computer-vision audit.
- VOID currently runs evidence-aware local workflows; it is not represented as an autonomous LLM agent.
- The optional API is a frontend contract only. This ZIP does not contain a deployed API, crawler, authentication service, cloud database or browser extension.
- The Cinema Lab's in-browser storyboard is illustrative; MP4 generation is a separate local CLI process requiring the listed tools.

## Licensing

The integrated cinematic engine is included in its own directory with its original MIT license, notices, skills and source documentation. See `UPSTREAM_NOTICES.md` and `cinematic-engine/LICENSE`. Keep those notices when redistributing the project.

### Publish the cinematic film inside the website

The Cinema Lab page includes a responsive film player at `out/cinema.html`. Run `npm run cinema:full` to generate the three photographic scene plates, render the 24-second MP4, assemble it, and automatically publish it to `out/media/scarlet-investigation.mp4`. Deploy the `out/` directory as the website root so the Cinema Lab player can load the film and poster assets. The generated film uses a photographic office plate with subtle camera motion and restrained evidence overlays rather than the previous cartoon-like SVG character artwork.

## December 2026 UI update

The `out/analyze.html` investigation page now uses a procedural 3D cellular intelligence orb instead of the decorative DNA graphic. VOID is a playable, smooth-shaded mini-dragon companion with drag rotation, WASD movement, arrow-key pose controls, a flame-breath interaction, a multi-step SCARLET walkthrough and report-aware helper actions. The VOID renderer is lazy-initialized and paused while its panel is closed to avoid background GPU work. See `out/README.md` for controls and setup notes.
