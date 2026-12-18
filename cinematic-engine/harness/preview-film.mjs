import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { compileFilm } from "./film.js";
import { SCRIPTS } from "./compile.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const gsapVersion = require("../package.json").dependencies.gsap;
const esc = value => String(value).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function sceneHtml(film, shot, scene, sceneIndex = 0, imageDataUri = "") {
  const colors = SCRIPTS[scene.script ?? film.script].colors;
  const w = film.width, h = film.height, seconds = shot.seconds;
  const wide = w > h;
  const cx = Math.round(w * 0.5);
  const dialogue = esc(scene.dialogue || film.title);
  const logline = esc(scene.logline || "");
  const commonDefs = `
  <defs>
    <linearGradient id="bg" x2="0" y2="1"><stop stop-color="${colors.sky}"/><stop offset="1" stop-color="${colors.ink}"/></linearGradient>
    <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".20"/><stop offset="1" stop-color="#fff" stop-opacity=".035"/></linearGradient>
    <linearGradient id="redGlow" x2="1" y2="0"><stop stop-color="${colors.accent}" stop-opacity="0"/><stop offset=".5" stop-color="${colors.accent}" stop-opacity=".9"/><stop offset="1" stop-color="${colors.accent}" stop-opacity="0"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="${colors.accent}" stop-opacity=".34"/><stop offset="1" stop-color="${colors.accent}" stop-opacity="0"/></radialGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="12" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="28"/></filter>
    <pattern id="grid" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0H0V54" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="1"/></pattern>
  </defs>`;
  let artwork = "";
  let animation = "";
  if (sceneIndex === 0) {
    // Scene 1: cinematic city approach and investigator silhouette.
    artwork = `
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <circle cx="${w*.76}" cy="${h*.25}" r="${h*.25}" fill="url(#halo)"/>
    <circle id="eclipse" cx="${w*.76}" cy="${h*.25}" r="${h*.105}" fill="${colors.accent}" opacity=".82" filter="url(#glow)"/>
    <g opacity=".45" fill="#08070b">
      ${Array.from({length:13},(_,i)=>{const x=i*w/13, bh=h*(.18+((i*37)%11)/45);return `<rect x="${x}" y="${h-bh}" width="${w/15}" height="${bh}" rx="4"/>`;}).join("")}
    </g>
    <g id="city" fill="#09070b" opacity=".92">
      <path d="M0 ${h*.72}L${w*.12} ${h*.59} ${w*.2} ${h*.68} ${w*.32} ${h*.49} ${w*.42} ${h*.66} ${w*.56} ${h*.53} ${w*.69} ${h*.67} ${w*.82} ${h*.50} ${w} ${h*.65}V${h}H0Z"/>
      ${Array.from({length:28},(_,i)=>`<rect x="${(i*71)%w}" y="${h*(.68+((i*13)%20)/100)}" width="5" height="18" fill="${colors.practical}" opacity=".55"/>`).join("")}
    </g>
    <g id="rain" stroke="#f8dfe5" stroke-opacity=".30" stroke-width="2">${Array.from({length:70},(_,i)=>{const x=(i*97)%w,y=(i*53)%h;return `<path d="M${x} ${y}l-24 62"/>`;}).join("")}</g>
    <g id="storefront" transform="translate(${w*.58} ${h*.43})">
      <rect x="0" y="0" width="${w*.25}" height="${h*.36}" rx="12" fill="#100b12" stroke="${colors.accent}" stroke-width="3"/>
      <rect x="18" y="18" width="${w*.25-36}" height="${h*.36-36}" rx="5" fill="url(#glass)" stroke="#fff" stroke-opacity=".2"/>
      <text x="36" y="68" fill="#fff" font-size="${h*.034}" font-family="Arial" letter-spacing="9">NEXUS / ACCESS</text>
      <rect x="36" y="100" width="${w*.19}" height="38" rx="6" fill="${colors.accent}" opacity=".9"/>
      <text x="54" y="126" fill="#fff" font-size="${h*.023}" font-family="Arial">ACCEPT ALL</text>
      <rect x="36" y="154" width="${w*.10}" height="30" rx="5" fill="none" stroke="#fff" stroke-opacity=".45"/>
      <text x="50" y="175" fill="#fff" font-size="${h*.018}" font-family="Arial">SETTINGS</text>
      <path d="M${w*.15} 154h${w*.07}" stroke="${colors.accent}" stroke-width="8" opacity=".95"/>
    </g>
    <g id="investigator" transform="translate(${w*.27} ${h*.82})">
      <ellipse cy="125" rx="150" ry="24" fill="#000" opacity=".5"/>
      <path d="M-62 8Q-85 60-102 180H100Q80 58 60 8Z" fill="#08070b" stroke="${colors.accent}" stroke-width="3"/>
      <path d="M-54 10Q-68-48-14-75Q52-85 66-23L53 24Z" fill="#d5a48f"/>
      <path d="M-60-34Q-78-118 2-126Q82-117 69-38L35-72L-28-66Z" fill="#09070b"/>
      <path d="M-45 18L-130 115M45 18L128 95" stroke="#08070b" stroke-width="34" stroke-linecap="round"/>
      <circle cx="20" cy="-38" r="5" fill="${colors.accent}"/>
    </g>
    <path d="M0 ${h*.93}H${w}" stroke="${colors.accent}" stroke-width="3" opacity=".8"/>
    <text x="${w*.055}" y="${h*.12}" fill="#fff" font-size="${h*.025}" font-family="Arial" letter-spacing="8">SCARLET / FIELD INVESTIGATION</text>
    <text x="${w*.055}" y="${h*.17}" fill="${colors.accent}" font-size="${h*.016}" font-family="Arial" letter-spacing="5">CASE 001 — THE HIDDEN CHOICE</text>`;
    animation = `
      tl.fromTo("#eclipse",{scale:.88,opacity:.55},{scale:1.12,opacity:.95,duration:${seconds},ease:"sine.inOut",transformOrigin:"50% 50%"},0);
      tl.fromTo("#storefront",{y:28,opacity:.25},{y:0,opacity:1,duration:2.2,ease:"power3.out"},.4);
      tl.fromTo("#investigator",{x:-90},{x:20,duration:${seconds},ease:"power1.inOut"},0);
      tl.fromTo("#city",{x:24},{x:-24,duration:${seconds},ease:"none"},0);
      tl.fromTo("#rain",{y:-90},{y:90,duration:1.2,repeat:${Math.max(1,Math.ceil(seconds/1.2))},ease:"none"},0);`;
  } else if (sceneIndex === 1) {
    // Scene 2: forensic evidence chamber, animated DNA and imbalance analysis.
    artwork = `
    <rect width="${w}" height="${h}" fill="#080b16"/>
    <rect width="${w}" height="${h}" fill="url(#grid)"/>
    <circle cx="${w*.5}" cy="${h*.48}" r="${h*.48}" fill="url(#halo)"/>
    <path d="M0 ${h*.12}H${w}" stroke="${colors.accent}" stroke-opacity=".6"/>
    <text x="${w*.06}" y="${h*.11}" fill="#fff" font-size="${h*.028}" font-family="Arial" letter-spacing="8">SCARLET / EVIDENCE LAB</text>
    <text x="${w*.06}" y="${h*.17}" fill="${colors.accent}" font-size="${h*.018}" font-family="Arial" letter-spacing="5">BEHAVIOURAL TRACE DETECTED</text>
    <g id="dna" transform="translate(${w*.49} ${h*.49})" fill="none" stroke-width="7" stroke-linecap="round">
      <path id="helixA" d="M0 -260 C190 -190 190 -70 0 0 C-190 70 -190 190 0 260" stroke="${colors.accent}" filter="url(#glow)"/>
      <path id="helixB" d="M0 -260 C-190 -190 -190 -70 0 0 C190 70 190 190 0 260" stroke="#8bdcff"/>
      ${Array.from({length:17},(_,i)=>{const y=-250+i*31;return `<path d="M${Math.sin(i*.55)*130} ${y}L${-Math.sin(i*.55)*130} ${y}" stroke="#d9e7ff" stroke-opacity=".65" stroke-width="3"/>`;}).join("")}
      <circle r="285" stroke="${colors.accent}" stroke-opacity=".22" stroke-dasharray="8 18"/>
    </g>
    <g id="evidenceLeft" transform="translate(${w*.07} ${h*.30})">
      <rect width="${w*.24}" height="${h*.43}" rx="14" fill="url(#glass)" stroke="#ff5268" stroke-width="2"/>
      <text x="30" y="48" fill="#ff7183" font-size="${h*.022}" font-family="Arial" letter-spacing="3">CHOICE A</text>
      <text x="30" y="110" fill="#fff" font-size="${h*.043}" font-family="Arial" font-weight="700">ACCEPT ALL</text>
      <rect x="30" y="145" width="${w*.18}" height="42" rx="6" fill="${colors.accent}"/>
      <text x="48" y="173" fill="#fff" font-size="${h*.022}" font-family="Arial">HIGH VISIBILITY</text>
      <path d="M30 225H${w*.18}" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
      <text x="30" y="275" fill="#ff7183" font-size="${h*.02}" font-family="Arial">PRIMARY ACTION</text>
      <text x="30" y="330" fill="#fff" font-size="${h*.05}" font-family="Arial" font-weight="700">92%</text>
      <text x="30" y="365" fill="#9ba8bf" font-size="${h*.018}" font-family="Arial">visual prominence</text>
    </g>
    <g id="evidenceRight" transform="translate(${w*.69} ${h*.30})">
      <rect width="${w*.24}" height="${h*.43}" rx="14" fill="url(#glass)" stroke="#8bdcff" stroke-width="2"/>
      <text x="30" y="48" fill="#8bdcff" font-size="${h*.022}" font-family="Arial" letter-spacing="3">CHOICE B</text>
      <text x="30" y="110" fill="#fff" font-size="${h*.043}" font-family="Arial" font-weight="700">REJECT</text>
      <rect x="30" y="145" width="${w*.08}" height="16" rx="4" fill="#8bdcff" opacity=".7"/>
      <text x="30" y="225" fill="#8bdcff" font-size="${h*.02}" font-family="Arial">SECONDARY ACTION</text>
      <text x="30" y="330" fill="#fff" font-size="${h*.05}" font-family="Arial" font-weight="700">08%</text>
      <text x="30" y="365" fill="#9ba8bf" font-size="${h*.018}" font-family="Arial">visual prominence</text>
    </g>
    <g id="scanBeam"><rect x="${w*.06}" y="${h*.23}" width="${w*.88}" height="5" fill="url(#redGlow)" filter="url(#glow)"/></g>
    <text x="${w*.5}" y="${h*.91}" text-anchor="middle" fill="#fff" font-size="${h*.024}" font-family="Arial" letter-spacing="5">ASYMMETRY CONFIRMED  /  EVIDENCE 02 OF 03</text>`;
    animation = `
      tl.fromTo("#dna",{rotation:-14,scale:.88},{rotation:14,scale:1.04,duration:${seconds},ease:"sine.inOut",transformOrigin:"50% 50%"},0);
      tl.fromTo("#evidenceLeft",{x:-90,opacity:0},{x:0,opacity:1,duration:1.2,ease:"power3.out"},.25);
      tl.fromTo("#evidenceRight",{x:90,opacity:0},{x:0,opacity:1,duration:1.2,ease:"power3.out"},.5);
      tl.fromTo("#scanBeam",{y:0,opacity:0},{y:${h*.60},opacity:1,duration:2.4,repeat:Math.max(0,Math.floor(${seconds}/3)-1),ease:"power1.inOut"},1);
      tl.fromTo("#helixA",{opacity:.55},{opacity:1,duration:${seconds},ease:"sine.inOut"},0);`;
  } else {
    // Scene 3: resolution; neutral, balanced interface and restored user agency.
    artwork = `
    <rect width="${w}" height="${h}" fill="#09151a"/>
    <circle cx="${w*.5}" cy="${h*.38}" r="${h*.62}" fill="#2dd4bf" opacity=".08" filter="url(#soft)"/>
    <rect width="${w}" height="${h}" fill="url(#grid)" opacity=".42"/>
    <text x="${w*.06}" y="${h*.12}" fill="#d8fff7" font-size="${h*.027}" font-family="Arial" letter-spacing="8">SCARLET / THE BETTER PATTERN</text>
    <text x="${w*.06}" y="${h*.18}" fill="#72e7d2" font-size="${h*.017}" font-family="Arial" letter-spacing="5">TRANSPARENT BY DESIGN</text>
    <g id="resolvedCard" transform="translate(${w*.23} ${h*.26})">
      <rect width="${w*.54}" height="${h*.52}" rx="24" fill="url(#glass)" stroke="#72e7d2" stroke-width="2"/>
      <text x="${w*.27}" y="${h*.075}" text-anchor="middle" fill="#fff" font-size="${h*.04}" font-family="Arial" font-weight="700">Your privacy. Your choice.</text>
      <text x="${w*.27}" y="${h*.125}" text-anchor="middle" fill="#b4d5d0" font-size="${h*.021}" font-family="Arial">Choose how your data is used. Change this anytime.</text>
      <rect x="${w*.045}" y="${h*.18}" width="${w*.45}" height="${h*.105}" rx="12" fill="#0c2426" stroke="#72e7d2" stroke-opacity=".7"/>
      <text x="${w*.075}" y="${h*.225}" fill="#fff" font-size="${h*.026}" font-family="Arial">Essential only</text>
      <text x="${w*.075}" y="${h*.26}" fill="#a6cbc4" font-size="${h*.017}" font-family="Arial">Required for the service</text>
      <circle cx="${w*.46}" cy="${h*.232}" r="13" fill="none" stroke="#72e7d2" stroke-width="3"/>
      <rect x="${w*.045}" y="${h*.31}" width="${w*.45}" height="${h*.105}" rx="12" fill="#0c2426" stroke="#72e7d2" stroke-opacity=".7"/>
      <text x="${w*.075}" y="${h*.355}" fill="#fff" font-size="${h*.026}" font-family="Arial">Personalisation</text>
      <text x="${w*.075}" y="${h*.39}" fill="#a6cbc4" font-size="${h*.017}" font-family="Arial">Optional and off by default</text>
      <circle cx="${w*.46}" cy="${h*.362}" r="13" fill="none" stroke="#72e7d2" stroke-width="3"/>
      <rect x="${w*.045}" y="${h*.445}" width="${w*.205}" height="${h*.052}" rx="9" fill="#72e7d2"/>
      <text x="${w*.147}" y="${h*.479}" text-anchor="middle" fill="#06201d" font-size="${h*.021}" font-family="Arial" font-weight="700">Save choices</text>
      <rect x="${w*.275}" y="${h*.445}" width="${w*.22}" height="${h*.052}" rx="9" fill="none" stroke="#d8fff7" stroke-width="2"/>
      <text x="${w*.385}" y="${h*.479}" text-anchor="middle" fill="#d8fff7" font-size="${h*.021}" font-family="Arial">Reject optional</text>
    </g>
    <g id="orbit" fill="none" stroke="#72e7d2" stroke-opacity=".55">
      <circle cx="${w*.5}" cy="${h*.53}" r="${h*.42}" stroke-width="2" stroke-dasharray="4 18"/>
      <circle cx="${w*.5}" cy="${h*.53}" r="${h*.47}" stroke-width="1" stroke-dasharray="2 22"/>
    </g>
    <g id="check" transform="translate(${w*.83} ${h*.31})">
      <circle r="${h*.055}" fill="#72e7d2" opacity=".16" stroke="#72e7d2" stroke-width="3"/>
      <path d="M-22 0l15 16 32-36" fill="none" stroke="#72e7d2" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <text x="${w*.5}" y="${h*.88}" text-anchor="middle" fill="#d8fff7" font-size="${h*.03}" font-family="Arial" letter-spacing="5">CLARITY IS A FEATURE. CONTROL BELONGS TO PEOPLE.</text>`;
    animation = `
      tl.fromTo("#resolvedCard",{y:100,opacity:0,scale:.94},{y:0,opacity:1,scale:1,duration:2,ease:"power3.out"},.3);
      tl.fromTo("#orbit",{rotation:-35},{rotation:35,duration:${seconds},ease:"sine.inOut",transformOrigin:"50% 50%"},0);
      tl.fromTo("#check",{scale:0,opacity:0},{scale:1,opacity:1,duration:.8,ease:"back.out(2)"},2.1);
      tl.fromTo("#resolvedCard",{filter:"brightness(.7)"},{filter:"brightness(1.15)",duration:1.2,repeat:1,yoyo:true},3);`;
  }
  if (imageDataUri) {
    const photo = `<image id="plate" href="${imageDataUri}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
    if (sceneIndex === 0) {
      artwork = `${photo}
        <rect width="${w}" height="${h}" fill="#05060a" opacity=".24"/>
        <rect width="${w}" height="${h}" fill="url(#redGlow)" opacity=".12"/>
        <path d="M0 ${h*.84}H${w}" stroke="#e34b58" stroke-opacity=".65"/>
        <text x="${w*.055}" y="${h*.12}" fill="#fff" font-size="${h*.025}" font-family="Arial" letter-spacing="8">SCARLET / FIELD INVESTIGATION</text>
        <text x="${w*.055}" y="${h*.17}" fill="#f28a92" font-size="${h*.016}" font-family="Arial" letter-spacing="5">CASE 001 — THE HIDDEN CHOICE</text>`;
      animation = `tl.fromTo("#plate",{scale:1.08,x:-18},{scale:1.18,x:0,duration:${seconds},ease:"none"},0);`;
    } else if (sceneIndex === 1) {
      artwork = `${photo}
        <rect width="${w}" height="${h}" fill="#05070c" opacity=".48"/>
        <rect x="${w*.06}" y="${h*.22}" width="${w*.34}" height="${h*.50}" rx="12" fill="#0b1118" fill-opacity=".88" stroke="#e66b76" stroke-opacity=".7" stroke-width="2"/>
        <rect x="${w*.60}" y="${h*.22}" width="${w*.34}" height="${h*.50}" rx="12" fill="#0b1118" fill-opacity=".88" stroke="#c7d4df" stroke-opacity=".55" stroke-width="2"/>
        <text x="${w*.09}" y="${h*.30}" fill="#f08a91" font-size="${h*.019}" font-family="Arial" letter-spacing="4">BEHAVIOURAL TRACE / 01</text>
        <text x="${w*.09}" y="${h*.39}" fill="#fff" font-size="${h*.045}" font-family="Arial" font-weight="700">ACCEPT ALL</text>
        <text x="${w*.09}" y="${h*.47}" fill="#c8cbd1" font-size="${h*.021}" font-family="Arial">Primary action · high visual weight</text>
        <path d="M${w*.09} ${h*.54}H${w*.35}" stroke="#f08a91" stroke-width="5"/>
        <text x="${w*.09}" y="${h*.64}" fill="#fff" font-size="${h*.035}" font-family="Arial">Evidence captured</text>
        <text x="${w*.63}" y="${h*.30}" fill="#aebbc7" font-size="${h*.019}" font-family="Arial" letter-spacing="4">BEHAVIOURAL TRACE / 02</text>
        <text x="${w*.63}" y="${h*.39}" fill="#fff" font-size="${h*.045}" font-family="Arial" font-weight="700">REJECT</text>
        <text x="${w*.63}" y="${h*.47}" fill="#c8cbd1" font-size="${h*.021}" font-family="Arial">Secondary action · low visual weight</text>
        <path d="M${w*.63} ${h*.54}H${w*.76}" stroke="#aebbc7" stroke-width="5" opacity=".55"/>
        <text x="${w*.63}" y="${h*.64}" fill="#fff" font-size="${h*.035}" font-family="Arial">Compare visibility</text>
        <text x="${w*.06}" y="${h*.12}" fill="#fff" font-size="${h*.025}" font-family="Arial" letter-spacing="8">SCARLET / EVIDENCE REVIEW</text>`;
      animation = `tl.fromTo("#plate",{scale:1.12,x:-12},{scale:1.2,x:12,duration:${seconds},ease:"none"},0); tl.fromTo("svg rect[stroke]",{opacity:0,y:18},{opacity:1,y:0,duration:1.1,stagger:.18,ease:"power3.out"},.3);`;
    } else {
      artwork = `${photo}
        <rect width="${w}" height="${h}" fill="#061b1b" opacity=".52"/>
        <rect x="${w*.22}" y="${h*.18}" width="${w*.56}" height="${h*.64}" rx="18" fill="#081a1b" fill-opacity=".92" stroke="#9ed8c9" stroke-opacity=".75" stroke-width="2"/>
        <text x="${w*.5}" y="${h*.29}" text-anchor="middle" fill="#f1f7f4" font-size="${h*.042}" font-family="Arial" font-weight="600">Your privacy. Your choice.</text>
        <text x="${w*.5}" y="${h*.35}" text-anchor="middle" fill="#b8cbc6" font-size="${h*.019}" font-family="Arial">Choose what you share. Change this anytime.</text>
        <rect x="${w*.27}" y="${h*.42}" width="${w*.46}" height="${h*.10}" rx="8" fill="#102b29" stroke="#9ed8c9" stroke-opacity=".7"/>
        <text x="${w*.30}" y="${h*.48}" fill="#fff" font-size="${h*.024}" font-family="Arial">Essential only</text>
        <rect x="${w*.27}" y="${h*.55}" width="${w*.46}" height="${h*.10}" rx="8" fill="#102b29" stroke="#9ed8c9" stroke-opacity=".45"/>
        <text x="${w*.30}" y="${h*.61}" fill="#fff" font-size="${h*.024}" font-family="Arial">Personalisation · optional</text>
        <rect x="${w*.27}" y="${h*.69}" width="${w*.22}" height="${h*.07}" rx="7" fill="#9ed8c9"/>
        <text x="${w*.38}" y="${h*.735}" text-anchor="middle" fill="#071b19" font-size="${h*.021}" font-family="Arial" font-weight="700">Save choices</text>
        <rect x="${w*.51}" y="${h*.69}" width="${w*.22}" height="${h*.07}" rx="7" fill="none" stroke="#d8e8e2" stroke-width="2"/>
        <text x="${w*.62}" y="${h*.735}" text-anchor="middle" fill="#f1f7f4" font-size="${h*.021}" font-family="Arial">Reject optional</text>
        <text x="${w*.06}" y="${h*.12}" fill="#fff" font-size="${h*.025}" font-family="Arial" letter-spacing="8">SCARLET / THE BETTER PATTERN</text>`;
      animation = `tl.fromTo("#plate",{scale:1.16,x:10},{scale:1.08,x:-8,duration:${seconds},ease:"none"},0); tl.fromTo("svg rect[stroke]",{opacity:0,y:20},{opacity:1,y:0,duration:1.2,stagger:.12,ease:"power3.out"},.35);`;
    }
  }
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(film.title)} — ${esc(shot.id)}</title>
<style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:${colors.ink}}
#root{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${colors.ink}}
svg{display:block;width:100%;height:100%}
#caption{position:absolute;left:5%;right:5%;bottom:2.5%;min-height:7%;display:flex;align-items:center;justify-content:center;text-align:center;color:${colors.line};font:600 ${Math.round(h*.027)}px/1.25 Arial,sans-serif;letter-spacing:.02em;text-shadow:0 2px 18px #000;padding:12px 24px;background:linear-gradient(90deg,transparent,#09070bd9 18%,#09070bd9 82%,transparent)}
</style>
<script src="https://cdn.jsdelivr.net/npm/gsap@${gsapVersion}/dist/gsap.min.js"></script>
</head><body>
<div id="root" data-composition-id="film" data-start="0" data-duration="${seconds}" data-width="${w}" data-height="${h}">
<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${logline}">${commonDefs}${artwork}</svg>
<div id="caption">${dialogue}</div>
</div>
<script>
const tl=gsap.timeline({paused:true});
${animation}
tl.fromTo("#caption",{opacity:0,y:24},{opacity:1,y:0,duration:.8,ease:"power2.out"},Math.max(0,${seconds}-.95));
window.__timelines=window.__timelines||{};
window.__timelines["film"]=tl;
</script></body></html>`;
}

export async function buildPreview(manifestPath, outputDir) {
  const manifest = JSON.parse(await readFile(resolve(manifestPath), "utf8"));
  const film = compileFilm(manifest);
  const photoPath = resolve("out/assets/scarlet-cinematic-hero.png");
  let imageDataUri = "";
  try { imageDataUri = `data:image/png;base64,${(await readFile(photoPath)).toString("base64")}`; } catch { /* Keep the vector fallback when the optional photo asset is absent. */ }
  const dir = resolve(outputDir);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < film.shots.length; i++) {
    const shot = film.shots[i];
    const sceneDir = join(dir, shot.id);
    await mkdir(sceneDir, { recursive: true });
    await writeFile(join(sceneDir, "index.html"), sceneHtml({
      ...film, script: manifest.script ?? "indigo"
    }, shot, manifest.scenes[i], i, imageDataUri));
  }
  await writeFile(join(dir, "timeline.json"), JSON.stringify({
    ...film, shots: film.shots.map(({ sheet, ...s }) => s)
  }, null, 2) + "\n");
  return { dir, scenes: film.shots.length, frames: film.totalFrames };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [manifest, output = "build/preview"] = process.argv.slice(2);
  if (!manifest) {
    console.error("Usage: node harness/preview-film.mjs <manifest.json> [output-directory]");
    process.exitCode = 2;
  } else {
    buildPreview(manifest, output)
      .then(result => console.log(`Generated ${result.scenes} deterministic HTML scenes (${result.frames} frames) in ${result.dir}. Not an MP4.`))
      .catch(err => { console.error(err.message); process.exitCode = 1; });
  }
}
