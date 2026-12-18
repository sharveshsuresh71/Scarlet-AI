import {compileFilm} from './lib/cinematic/film.js';
import {SCRIPTS} from './lib/cinematic/compile.js';
const $=s=>document.querySelector(s);
const E={json:$('#reportJson'),title:$('#filmTitle'),aspect:$('#aspect'),script:$('#script'),load:$('#loadLatest'),state:$('#sourceState'),summary:$('#sourceSummary'),generate:$('#generate'),reset:$('#reset'),status:$('#status'),output:$('#output'),outTitle:$('#outTitle'),outMeta:$('#outMeta'),palette:$('#palette'),storyboard:$('#storyboard'),sheets:$('#sheets'),downloadJson:$('#downloadJson'),downloadMd:$('#downloadMd')};
let report=null,film=null,manifest=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function loadLatest(){
 try{const raw=localStorage.getItem('scarlet.latestScan.v1');if(!raw)return null;return JSON.parse(raw)}catch{return null}
}
function setReport(r){report=r;E.state.textContent=r?'REPORT LOADED':'NO REPORT LOADED';E.summary.textContent=r?`${r.url||'Pasted content'} · ${r.findings?.length||0} potential finding(s) · trust indicator ${r.trust_score??'—'}/100`:'Run an investigation first, or paste a report JSON below.';if(r)E.json.value=JSON.stringify(r,null,2)}
function readReport(){const raw=E.json.value.trim();if(raw){try{return JSON.parse(raw)}catch{throw new Error('The imported report is not valid JSON.')}}if(report)return report;throw new Error('No investigation report is loaded. Run SCARLET Investigate or import a report JSON.')}
function sceneLine(kind,r,top){
 const target=(r.url||'the pasted content').slice(0,110);
 const n=(r.findings||[]).length;
 const score=r.trust_score??'—';
 if(kind==='establish')return n?`Scan of ${target}: ${n} potential signal${n===1?'':'s'} found in the supplied text. Trust indicator ${score}/100, a heuristic estimate.`:`Scan of ${target}: no matching signals in the supplied text. This does not prove the full journey is free of pressure patterns.`;
 if(kind==='reveal'){
  if(!top.length)return 'No signal is shown as evidence. Only the captured text was checked.';
  return top.slice(0,2).map(f=>{const q=f.evidence?.[0]?` Quoted text: "${String(f.evidence[0]).slice(0,100)}".`:'';return `${f.name||'Unclassified signal'} (${Math.round((Number(f.confidence)||0)*100)}% confidence).${q}`}).join(' ');
 }
 const rec=top[0]?.recommendation;
 return rec?String(rec).slice(0,220):'Each signal needs human verification in the live journey before any conclusion is drawn.';
}
function build(){
 try{
  const r=readReport(),findings=Array.isArray(r.findings)?r.findings:[],top=findings.slice(0,3),script=E.script.value,aspect=E.aspect.value;
  const scenes=[
   {seconds:8,logline:sceneLine('establish',r,top),dialogue:(r.url?`Scanned: ${r.url}`:'Scanned: pasted content').slice(0,170)},
   {seconds:8,logline:sceneLine('reveal',r,top),dialogue:top[0]?`Evidence detected: ${top[0].name}. Verify the journey.`:'No rule signal found. Continue the investigation.'},
   {seconds:8,logline:sceneLine('resolve',r,top),dialogue:top[0]?.recommendation?String(top[0].recommendation).slice(0,170):'Verify each signal in the live journey.'}
  ];
  manifest={title:(E.title.value.trim()||'SCARLET Evidence Reel').slice(0,80),aspect,script,scenes};
  film=compileFilm(manifest);
  setReport(r);renderFilm(film,r,scenes);E.status.textContent='Shot plan compiled: 3 scenes · 24 seconds · 576 frames at 24 FPS.';
 }catch(err){E.status.textContent=err.message;E.output.hidden=true}
}
function adaptSheet(sheet){
 return String(sheet||'')
  .replace(/^# html-anime$/m,'# SCARLET CINEMATIC ENGINE')
  .replace(/Write films\//g,'Write cinematic-engine/films/')
  .replace(/skills\/(html-anime-[^,\s]+)/g,'cinematic-engine/skills/$1')
  .replace(/films\/roof\/index\.html/g,'cinematic-engine/films/roof/index.html');
}
function renderFilm(f,r,scenes){
 E.output.hidden=false;E.outTitle.textContent=f.title;E.outMeta.textContent=`${f.totalSeconds}s · ${f.fps} FPS · ${f.totalFrames} frames · ${f.width}×${f.height} · ${f.shots.length} scenes`;
 const colors=SCRIPTS[E.script.value].colors;
 E.palette.innerHTML=Object.entries(colors).map(([k,v])=>`<span class="swatch"><i style="background:${esc(v)}"></i>${esc(k)} ${esc(v)}</span>`).join('');
 const kinds=['establish','reveal','resolve'],names=['Establish the target','Reveal the evidence','Restore user control'];
 E.storyboard.innerHTML=scenes.map((s,i)=>`<article class="scene-card"><div class="scene-frame" data-kind="${kinds[i]}" style="--sky:${esc(colors.sky)};--ink:${esc(colors.ink)};--moon:${esc(colors.moon)};--accent:${esc(colors.accent)}"><div class="scene-silhouette"></div><div class="scene-figure"></div><span class="scene-caption">SCENE 0${i+1} · ${i*8}.00–${(i+1)*8}.00</span></div><div class="scene-info"><span class="num">SHOT SEQUENCE / 0${i+1}</span><h3>${esc(names[i])}</h3><p>${esc(s.logline)}</p></div></article>`).join('');
 E.sheets.innerHTML=f.shots.map((s,i)=>`<details class="sheet" ${i===0?'open':''}><summary>Scene ${String(i+1).padStart(2,'0')} · ${s.seconds}s · ${s.startFrame}–${s.endFrame-1} frames</summary><pre>${esc(adaptSheet(s.sheet))}</pre></details>`).join('');
}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
E.load.addEventListener('click',()=>{const r=loadLatest();if(!r){E.status.textContent='No saved SCARLET report found in this browser. Run an investigation first.';return}setReport(r);E.status.textContent='Latest local investigation loaded.'});
E.generate.addEventListener('click',build);
E.reset.addEventListener('click',()=>{E.json.value='';E.output.hidden=true;film=null;manifest=null;E.status.textContent='Composer reset.';setReport(null)});
E.downloadJson.addEventListener('click',()=>{if(!manifest)return;download('scarlet-cinematic-manifest.json',JSON.stringify(manifest,null,2),'application/json')});
E.downloadMd.addEventListener('click',()=>{if(!film)return;const md=[`# ${film.title}`,'',`${film.totalSeconds}s · ${film.fps} FPS · ${film.totalFrames} frames · ${film.aspect}`,'',...film.shots.flatMap((s,i)=>[`---`,`## Scene ${i+1} · ${s.seconds}s · frames ${s.startFrame}–${s.endFrame-1}`,'',adaptSheet(s.sheet),''])].join('\n');download('scarlet-cinematic-shot-sheets.md',md,'text/markdown')});
const latest=loadLatest();if(latest)setReport(latest);

const filmPlayer=document.querySelector('#scarletFilm');
const filmMissing=document.querySelector('#filmMissing');
if(filmPlayer&&filmMissing){filmPlayer.addEventListener('loadedmetadata',()=>{filmMissing.hidden=true;});filmPlayer.addEventListener('error',()=>{filmMissing.hidden=false;});if(filmPlayer.readyState>=1)filmMissing.hidden=true;}
