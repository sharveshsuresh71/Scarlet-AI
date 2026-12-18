import {scanContent} from './lib/scan.js';
import {liveAnalyze,getApiBase,setApiBase} from './lib/api.js';
import {saveScan,loadHistory,loadLatest,clearHistory,trendFor} from './lib/history.js';
import {storyFromReport} from './lib/story.js';
const $=s=>document.querySelector(s);
const E={storyPanel:$('#storyPanel'),storyBody:$('#storyBody'),copyStory:$('#copyStory'),form:$('#form'),url:$('#url'),text:$('#text'),api:$('#apiBase'),useAi:$('#useAi'),run:$('#run'),status:$('#status'),result:$('#resultPanel'),meta:$('#resMeta'),score:$('#score'),scoreBar:$('#scoreBar'),subs:$('#subs'),summary:$('#summary'),findings:$('#findings'),count:$('#findingCount'),limitations:$('#limitations'),inventory:$('#inventory'),disclaimer:$('#disclaimer'),history:$('#historyPanel'),chart:$('#chart'),hist:$('#histList'),clear:$('#clear'),json:$('#exportJson'),csv:$('#exportCsv'),print:$('#printReport'),compare:$('#compare'),comparison:$('#comparison'),launcher:$('#voidLauncher'),voidPanel:$('#voidGuide'),voidClose:$('#voidClose'),voidReply:$('#voidReply')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={manipulation:'Manipulation',transparency:'Transparency',user_control:'User control',accessibility:'Accessibility',security:'Security'};
let current=null;
E.api.value=getApiBase();
const params=new URLSearchParams(location.search);if(params.get('url'))E.url.value=params.get('url');if(params.get('content'))E.text.value=params.get('content');
E.api.addEventListener('change',()=>setApiBase(E.api.value));
function validUrl(s){if(!s)return true;try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}}
function stripTags(s){const d=new DOMParser().parseFromString(s,'text/html');d.querySelectorAll('script,style,noscript,template').forEach(n=>n.remove());return (d.body?.textContent||'').replace(/\s+/g,' ').trim()}
function merge(a,b){const out=[...(a||[])],seen=new Set(out.map(f=>(f.pattern_id||f.name||'').toLowerCase()));for(const f of b||[]){const k=(f.pattern_id||f.name||'').toLowerCase();if(!seen.has(k)){out.push(f);seen.add(k)}}return out}
E.form.addEventListener('submit',async ev=>{
 ev.preventDefault();const url=E.url.value.trim(),raw=E.text.value.trim();
 if(!url&&!raw){E.status.textContent='Enter a target URL or paste page text / HTML.';return}
 if(!raw&&!(E.useAi.checked&&getApiBase())){E.status.textContent='URL-only input cannot be inspected locally. Paste the page text or HTML, or configure the AI backend for a server-side URL investigation.';return}
 if(!validUrl(url)){E.status.textContent='Enter a valid http:// or https:// URL without embedded credentials.';return}
 setApiBase(E.api.value);const isHtml=/<(?:!doctype|html|body|button|input|form|a|div|section|label)\b/i.test(raw);
 const local=scanContent({url,text:isHtml?stripTags(raw):raw,html:isHtml?raw:''});let result=local;
 E.run.disabled=true;E.status.textContent='Inspecting supplied evidence locally…';
 try{
  if(E.useAi.checked){
   if(!getApiBase())E.status.textContent='No API configured. Showing local evidence analysis.';
   else{
    E.status.textContent='Requesting optional AI-assisted review…';
    const live=await liveAnalyze({url,text:raw||null},{onWaking:()=>E.status.textContent='SCARLET API is waking. Retrying once…'});
    if(live)result={...local,...live,sub_scores:local.sub_scores,findings:merge(live.findings,local.findings),page_inventory:local.page_inventory,choice_set:local.choice_set,limitations:[...(live.limitations||[]),...local.limitations],source:'scarlet-ai-assisted+local'};
    else {E.status.textContent='AI API unavailable. No page content was inspected, so no score or report was generated.';if(!raw)return;}
   }
  }
  if(!raw&&url)result.limitations=[...(result.limitations||[]),'URL-only mode: the page content was not fetched or inspected. Configure a secure backend for live URL investigation.'];
  current=result;render(result);saveScan(result);renderHistory(result.url);
  if(!E.status.textContent.includes('unavailable')&&!E.status.textContent.includes('No API'))E.status.textContent=!raw&&url?'URL saved as context; no page content was inspected.':'Investigation complete.';
 }catch(err){E.status.textContent=`Investigation failed safely: ${err?.message||'unexpected error'}`}
 finally{E.run.disabled=false}
});
function render(r){
 E.result.hidden=false;const score=Math.max(0,Math.min(100,Number(r.trust_score)||0)),grade=r.grade||(score>=70?'green':score>=45?'amber':'red');
 E.meta.textContent=`${r.url||'Pasted content'} · ${r.source||'local'} · ${new Date(r.scanned_at).toLocaleString()}`;
 E.score.textContent=score;E.score.style.color=grade==='green'?'var(--green)':grade==='amber'?'var(--amber)':'var(--red)';E.scoreBar.style.width=`${score}%`;E.scoreBar.style.background=grade==='green'?'var(--green)':grade==='amber'?'var(--amber)':'var(--red)';
 E.subs.innerHTML=r.sub_scores?Object.entries(r.sub_scores).map(([k,v])=>`<li>${esc(labels[k]||k)}<b>${esc(v)}</b></li>`).join(''):'';
 const fs=r.findings||[];E.count.textContent=`${fs.length} SIGNAL${fs.length===1?'':'S'}`;
 E.summary.textContent=r.summary||`${fs.length} potential signal(s) identified. The trust indicator is heuristic and does not establish intent or a legal violation.`;
 E.findings.innerHTML=fs.length?fs.map(f=>`<li data-sev="${esc(f.severity||'medium')}"><span class="name">${esc(f.name||f.pattern_id||'Unclassified finding')}</span><span class="sev">${esc(f.severity||'unrated')} · ${Math.round((Number(f.confidence)||0)*100)}% confidence · ${esc(f.review_status||'human review required')}</span>${f.evidence?.length?`<ul>${f.evidence.map(x=>`<li>“${esc(x)}”</li>`).join('')}</ul>`:''}${f.recommendation?`<p class="recommendation">${esc(f.recommendation)}</p>`:''}${f.detection_method?`<p class="finding-meta">METHOD / ${esc(f.detection_method)}</p>`:''}${f.eu_references?.length?`<div class="eu">Potentially relevant references: ${f.eu_references.map(esc).join('; ')}</div>`:''}</li>`).join(''):'<li data-sev="low"><span class="name">No matching heuristic signals</span><p class="recommendation">No rule matched the supplied evidence. This does not prove the page is free of deceptive patterns. Dynamic interactions and visual hierarchy may not be represented.</p></li>';
 const lim=[...(r.limitations||[])];if(r.page_inventory)lim.unshift('Inventory: '+(r.page_inventory.controls||0)+' controls, '+(r.page_inventory.forms||0)+' forms, '+(r.page_inventory.images||0)+' images.');
 if(r.choice_set)lim.unshift(`Choice-set review: ${r.choice_set.findings||0} potential imbalance signals across ${r.choice_set.controls||0} controls.`);
 E.limitations.innerHTML=lim.map(x=>`<li>${esc(x)}</li>`).join('');
 const inv=r.page_inventory||{};const invItems=[['Controls',inv.controls],['Forms',inv.forms],['Images',inv.images],['Images missing alt',inv.images_without_alt],['Checked optional controls',inv.checked_optional]];
 E.inventory.innerHTML=invItems.map(([k,v])=>`<li>${esc(k)}<b>${v==null?'—':esc(v)}</b></li>`).join('');
 E.disclaimer.textContent=r.disclaimer||'Automated analysis, not legal advice or proof of intent. Verify every finding manually.';
 E.comparison.hidden=true;
renderStory(r);
if(E.voidReply)E.voidReply.textContent=voidAnswer('explain');
}
let storyText='';
function renderStory(r){
 const s=storyFromReport(r);
 if(!s){E.storyPanel.hidden=true;storyText='';return}
 E.storyPanel.hidden=false;
 E.storyBody.innerHTML=`<h3 class="story-headline">${esc(s.headline)}</h3>`+s.sections.map(sec=>`<section class="story-section"><p class="story-label">${esc(sec.label)}</p><h4>${esc(sec.title)}</h4>${sec.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`).join('');
 storyText=[s.headline,...s.sections.flatMap(sec=>[sec.title,...sec.paragraphs])].join('\n\n');
}
E.copyStory?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(storyText);E.copyStory.textContent='Copied';}catch{E.copyStory.textContent='Copy failed'}setTimeout(()=>{E.copyStory.textContent='Copy story'},1600)});
function renderHistory(url){const all=loadHistory();if(!all.length){E.history.hidden=true;return}E.history.hidden=false;const pts=(url?trendFor(url):all.map(h=>({t:h.scanned_at,v:h.trust_score}))).slice(-30);E.chart.innerHTML=sparkline(pts);E.hist.innerHTML=all.slice(-10).reverse().map(h=>`<li><span>${esc(h.url||'Pasted content')}</span><span>${esc(h.trust_score)} · ${esc(new Date(h.scanned_at).toLocaleDateString())}</span></li>`).join('')}
function sparkline(pts){if(pts.length<2)return '<p class="meta">Run this investigation again to build a trend.</p>';const W=620,H=150,P=14,x=i=>P+i*(W-2*P)/(pts.length-1),y=v=>P+(1-v/100)*(H-2*P),line=pts.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' '),dots=pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="3.5" fill="#ff304d"><title>${esc(p.v)} · ${esc(new Date(p.t).toLocaleDateString())}</title></circle>`).join('');return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trust indicator trend"><path d="${line}" fill="none" stroke="#ff304d" stroke-width="2.5"/>${dots}</svg>`}
function download(name,blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function filePart(s){return String(s||'scarlet-report').replace(/[^a-z0-9-_]+/gi,'-').replace(/^-|-$/g,'').slice(0,50)||'scarlet-report'}
E.json.addEventListener('click',()=>{if(current)download(`${filePart(current.url)}-scarlet.json`,new Blob([JSON.stringify(current,null,2)],{type:'application/json'}))});
E.csv.addEventListener('click',()=>{if(!current)return;const rows=[['Pattern','Category','Severity','Confidence','Review status','Evidence','Recommendation'],...(current.findings||[]).map(f=>[f.name,f.category,f.severity,f.confidence,f.review_status,(f.evidence||[]).join(' | '),f.recommendation])];const csv=rows.map(r=>r.map(v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`}).join(',')).join('\r\n');download(`${filePart(current.url)}-findings.csv`,new Blob([csv],{type:'text/csv;charset=utf-8'}))});
E.print.addEventListener('click',()=>{if(current)window.print()});
E.compare.addEventListener('click',()=>{if(!current)return;const prior=loadHistory().filter(h=>(h.url||'')===(current.url||'')&&h.scanned_at!==current.scanned_at).slice(-1)[0];E.comparison.hidden=false;if(!prior){E.comparison.textContent='No earlier scan for this exact URL is stored in this browser yet.';return}const old=new Set((prior.findings||[]).map(f=>f.name)),now=new Set((current.findings||[]).map(f=>f.name)),added=[...now].filter(x=>!old.has(x)),gone=[...old].filter(x=>!now.has(x)),delta=Number(current.trust_score)-Number(prior.trust_score);E.comparison.textContent=`Previous ${prior.trust_score} → current ${current.trust_score} (${delta>0?'+':''}${delta}). New signals: ${added.join(', ')||'none'}. No longer detected: ${gone.join(', ')||'none'}. Changed coverage or page content can affect comparisons.`});
E.clear.addEventListener('click',()=>{clearHistory();E.history.hidden=true});
function voidAnswer(mode){
 if(!current)return 'Run an investigation first. I need actual evidence before preparing an analysis.';
 const fs=current.findings||[],high=fs.filter(f=>f.severity==='high'),top=fs.slice(0,4);
 if(mode==='explain')return fs.length?`SCARLET surfaced ${fs.length} potential signal(s), ${high.length} marked high severity. Trust indicator: ${current.trust_score}/100. Priority signals: ${top.map(f=>`${f.name} (${Math.round((f.confidence||0)*100)}% confidence)`).join('; ')}. Confidence is a heuristic estimate, not a probability of wrongdoing.`:`No matching rule fired on the supplied material. That is not a clean bill of health; inspect dynamic flows, visual hierarchy and the complete journey.`;
 if(mode==='fixes')return fs.length?`Ethical redesign priorities: ${top.map(f=>`${f.name}: ${f.recommendation||'review the interface choice'}`).join(' ')} General principles: equal prominence for accept/reject, total price before commitment, neutral opt-out language, optional consent off by default, and self-service cancellation.`:'No specific pattern was flagged. General principles: clear total pricing, neutral labels, equally accessible refusal, no artificial urgency and simple cancellation.';
 if(mode==='verify')return `Verification checklist: reproduce ${top.map(f=>f.name).join(', ')||'the full consent, checkout and cancellation flow'} in a fresh session; capture screenshots at every step; record the exact button labels and selected states; test keyboard navigation; repeat on mobile; preserve timestamps and page state. ${current.limitations?.[0]||''}`;
 return `SCARLET executive brief — ${current.url||'Pasted page evidence'}. Trust indicator ${current.trust_score}/100. ${fs.length} potential signal(s), ${high.length} high severity. Priority: ${top.map(f=>f.name).join(', ')||'no matching rules'}. All findings require human verification.`;
}
// VOID visibility is controlled by void-companion.js so the 3D character pauses while closed.
document.querySelectorAll('[data-void]').forEach(b=>b.addEventListener('click',()=>E.voidReply.textContent=voidAnswer(b.dataset.void)));
const latest=loadLatest();if(latest){current=latest;render(latest)}
renderHistory('');
