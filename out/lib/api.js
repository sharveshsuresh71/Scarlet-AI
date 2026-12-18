const KEY='scarlet.apiBase',CACHE_KEY='scarlet.liveCache.v2',CACHE_MS=5*60*1000;
export function getApiBase(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
export function setApiBase(v){try{localStorage.setItem(KEY,(v||'').trim().replace(/\/+$/,''))}catch{}}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
function cacheGet(k){try{const hit=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')[k];return hit&&Date.now()-hit.at<CACHE_MS?hit.data:null}catch{return null}}
function cacheSet(k,data){try{const c=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}');c[k]={at:Date.now(),data};const keys=Object.keys(c);for(const old of keys.slice(0,Math.max(0,keys.length-30)))delete c[old];localStorage.setItem(CACHE_KEY,JSON.stringify(c))}catch{}}
export async function liveAnalyze({url,text},{timeoutMs=25000,onWaking}={}){
 const base=getApiBase();if(!base)return null;const key=hash(`${url||''}|${text||''}`);const cached=cacheGet(key);if(cached)return {...cached,source:'scarlet-ai-assisted (cached)'};
 let data=await attempt(base,{url,text},timeoutMs);if(!data){onWaking?.();await new Promise(r=>setTimeout(r,3500));data=await attempt(base,{url,text},timeoutMs)}if(data)cacheSet(key,data);return data;
}
async function attempt(base,{url,text},timeoutMs){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeoutMs);
 try{const res=await fetch(`${base}/api/v1/analyze`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:url||null,text:text||null}),signal:ctrl.signal});if(!res.ok)return null;return normalize(await res.json(),url)}
 catch{return null}finally{clearTimeout(timer)}
}
function normalize(d,url){
 const trust=Math.round(Number(d?.trust_score?.overall??d?.trust_score??50));
 return {url:url||d.url||'',scanned_at:new Date().toISOString(),source:'scarlet-ai-assisted',trust_score:Math.max(0,Math.min(100,trust)),grade:trust>=70?'green':trust>=45?'amber':'red',sub_scores:null,findings:(d.detected_patterns||d.findings||[]).map(p=>({pattern_id:(p.pattern_id||p.pattern_name||p.name||'unknown').toLowerCase().replace(/\s+/g,'_'),name:p.pattern_name||p.name||'AI-assisted finding',category:p.category||'AI-assisted',severity:p.severity||'medium',confidence:Number(p.confidence??.5),evidence:Array.isArray(p.evidence)?p.evidence:[],recommendation:p.recommendation||'Review this signal manually.',review_status:'ai_assisted_potential_finding',detection_method:'configured-ai-backend',eu_references:p.eu_references||[]})),summary:d.ai_summary||d.summary||'',limitations:Array.isArray(d.limitations)?d.limitations:[],disclaimer:'AI-assisted automated analysis. Not legal advice or proof of intent. Verify evidence manually.'}
}
