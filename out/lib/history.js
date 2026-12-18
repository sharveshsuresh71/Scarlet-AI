const KEY='scarlet.history.v2',LATEST='scarlet.latestScan.v1',MAX=50;
export function loadHistory(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
export function saveScan(result){
  const list=loadHistory();list.push({url:result.url||'',scanned_at:result.scanned_at,trust_score:result.trust_score,grade:result.grade,source:result.source,findings:(result.findings||[]).map(f=>({name:f.name,pattern_id:f.pattern_id,severity:f.severity,confidence:f.confidence})).slice(0,100)});
  try{localStorage.setItem(KEY,JSON.stringify(list.slice(-MAX)));localStorage.setItem(LATEST,JSON.stringify(result));}catch{}
}
export function loadLatest(){try{return JSON.parse(localStorage.getItem(LATEST)||'null')}catch{return null}}
export function clearHistory(){try{localStorage.removeItem(KEY)}catch{}}
export function trendFor(url){return loadHistory().filter(h=>h.url===url).map(h=>({t:h.scanned_at,v:h.trust_score}))}
