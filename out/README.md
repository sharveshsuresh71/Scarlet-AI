# SCARLET AI

SCARLET AI investigates potentially deceptive website interfaces using local evidence-based heuristics and an optional configured analysis API.

## Run the website
From the project root, run:

```powershell
python -m http.server 8000 --directory out
```

Then open `http://localhost:8000/`.

## Pages
- `index.html` — redesigned SCARLET landing page with custom ruby-glass 3D artwork, responsive editorial sections and an interactive evidence preview.
- `analyze.html` — investigation console, local text/HTML rules, structural consent checks, evidence report, history, exports and VOID assistant.
- `cinema.html` — cinematic storyboard and render-manifest builder for investigation reports.

## Scope and limitations
The local analyzer inspects only page text and HTML explicitly pasted by the user. It does not fetch a URL, run a live browser journey, inspect network requests or measure computed visual layout. A URL can be used as report context; URL-only analysis requires a configured server backend. Rule matches are heuristic leads and need manual verification.

VOID currently provides evidence-aware local explanations and checklists. It is not represented as an autonomous LLM agent. The optional API client expects `/api/v1/analyze`; no API server is included in this frontend archive.

For cinematic MP4 rendering, see the root README and `../cinematic-engine/`.

## VOID 3D companion and cell orb

The investigation page now replaces the decorative DNA helix with a live Three.js cell orb and a playable mini-dragon companion named VOID. Three.js is loaded lazily from jsDelivr when the browser is idle; the dragon scene is initialized only after opening VOID and its render loop pauses when the panel closes. The orb and dragon cap device pixel ratio to reduce GPU load.

On `analyze.html`:

- Open **Meet VOID** to reveal the 3D mini dragon and guided walkthrough.
- Drag the dragon to rotate it.
- Use **W/A/S/D** to move its position and the arrow keys to change its pose.
- Select **Breathe flame** (or press Space while the companion is open) for a short flame burst.
- Use the walkthrough controls to learn target input, optional backend setup, scanning, evidence review, VOID report help, exports/history and Cinema Lab.
- Ask VOID to explain findings, suggest ethical fixes, build a verification plan or prepare a brief from the latest report.

The 3D assets are procedurally modeled in Three.js, not pre-rendered SVGs. A modern browser with WebGL and internet access for the Three.js CDN is required for the 3D scenes. The investigation form and report remain usable if WebGL is unavailable.
