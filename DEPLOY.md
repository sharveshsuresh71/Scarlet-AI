# SCARLET AI — deployment guide

## Deployment diagram

```mermaid
flowchart LR
  subgraph Author["Local build machine (not deployed)"]
    A1[Investigate report JSON] --> A2[Cinema Lab manifest]
    A2 --> A3[cinematic-engine CLI<br/>Playwright + FFmpeg]
    A3 --> A4[scarlet-investigation.mp4]
  end

  subgraph Static["Static host (Vercel / Netlify / GitHub Pages)"]
    S1[out/index.html<br/>landing]
    S2[out/analyze.html<br/>investigation console]
    S3[out/cinema.html<br/>Cinema Lab]
    S4[out/lib/*.js<br/>scanner, history, API client]
    S5[out/media/*.mp4<br/>published film]
  end

  subgraph Browser["User's browser"]
    B1[localStorage<br/>history, latest scan, API base]
    B2[Pasted text / HTML<br/>never leaves the device<br/>unless AI mode is on]
  end

  subgraph Optional["Optional backend (not in this ZIP)"]
    O1[POST /api/v1/analyze]
    O2[SSRF guard, DNS and redirect revalidation,<br/>rate limit, timeout]
    O3[Isolated headless browser]
    O4[(Scan store)]
    O1 --> O2 --> O3 --> O4
  end

  A4 -->|copy into out/media| S5
  S2 --> S4
  S3 --> S4
  S4 <--> B1
  B2 --> S4
  S4 -. "only if AI mode and API base set" .-> O1
```

## What runs where

| Piece | Where it runs | Required for a demo |
|---|---|---|
| Landing page, investigation console, Cinema Lab | Static host | Yes |
| Local scanner (`out/lib/scan.js`) | User's browser | Yes |
| History, comparison, exports | User's browser (localStorage) | Yes |
| MP4 film | Pre-rendered on a build machine, then committed to `out/media/` | Optional |
| Live URL investigation | Optional backend (not included) | No |

## Recommended host: Vercel

Vercel is the best fit: the static site needs no server, `vercel.json` is already configured, deploys are automatic on every push, and previews are created for each branch. Netlify also works with the same settings. GitHub Pages works but lacks the header configuration in `vercel.json`.

## Deploy the static site

1. Push the repository. Keep `out/` as the publish root.
2. **Vercel:** import the repo. `vercel.json` already sets `outputDirectory` to `out` and adds security headers. No build command is needed.
3. **Netlify:** build command empty, publish directory `out`.
4. **GitHub Pages:** publish from the `out/` folder (via a `gh-pages` branch or Pages action).
5. Smoke test after deploy: open `/analyze`, paste sample markup, run an investigation, export JSON, reload and confirm history persists, and open `/cinema` and confirm the film plays.

## Pre-deploy checklist

- `npm test` passes: scanner suite plus deploy-integrity suite (no imports escaping `out/`, no broken local links, no selectors pointing at missing IDs).
- `npm run check` passes (syntax check for all browser modules).
- The film exists at `out/media/scarlet-investigation.mp4` if the Cinema Lab player is used.
- No API base URL is hard-coded. Users enter one only in the console.
- No live URL fetching is claimed on the page. Copy must match the static scope.

## Adding the optional backend later

The frontend expects `POST {base}/api/v1/analyze` with `{ url, text }` and returns findings and a trust score. Before exposing it publicly, add:

- Private-network and link-local blocking, with DNS and redirect revalidation on every hop.
- Request timeout, per-IP rate limit and a request-size cap.
- Headless browser in an isolated container with no credentials and no persistent profile.
- Deploy as a separate service (for example a container on Render, Fly or Cloud Run), then set its origin in CORS. Set `CORS_ORIGIN` to the static site origin only.

## Known limits

- Local mode inspects only supplied content, not live pages.
- The Cinema Lab browser preview is illustrative. The MP4 comes from the local render pipeline.
- Findings are heuristic and need human verification before any public claim.
