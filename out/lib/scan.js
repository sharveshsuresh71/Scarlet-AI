import { PATTERNS } from './taxonomy.js';

// SCARLET local scanner v2.
// Works in browsers AND Node (no DOMParser dependency), so the structural
// checks are unit-testable. It is heuristic: every finding carries a
// review_status and must be verified by a human against the live journey.

const SEV_FACTOR = { low: 0.5, medium: 1, high: 1.5 };
const DEFAULT_WEIGHT = { high: 10, medium: 6, low: 3 };
const ACC_WEIGHT = { image_alt: 6, missing_labels: 10, unnamed_controls: 8, low_contrast: 7, small_text: 5, complex_language: 4 };
const SUB_FOR = {
  urgency: 'manipulation', confirmshaming: 'manipulation', nagging: 'manipulation',
  fake_social_proof: 'manipulation', disguised_ads: 'manipulation',
  hidden_costs: 'transparency', sneak_basket: 'transparency', privacy_zuckering: 'transparency',
  subscription_trap: 'transparency',
  forced_continuity: 'user_control', roach_motel: 'user_control', trick_questions: 'user_control',
  forced_action: 'user_control', obstruction: 'user_control', preticked: 'user_control',
  choice_set_imbalance: 'user_control', visual_choice_asymmetry: 'user_control', hidden_refusal_control: 'user_control',
  image_alt: 'accessibility', missing_labels: 'accessibility', unnamed_controls: 'accessibility',
  low_contrast: 'accessibility', small_text: 'accessibility', complex_language: 'accessibility',
};
const VOID_TAGS = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'source', 'wbr']);
const MAX_HTML = 300000;

const clean = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);

function attrs(src) {
  const out = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(src))) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return out;
}

// Minimal element extractor: tag name, attributes, and inner markup up to the matching close tag.
function elements(html) {
  const out = [];
  const re = /<([a-z][a-z0-9]*)\b([^>]*?)\/?>/gi;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase();
    let inner = '';
    if (!VOID_TAGS.has(tag)) {
      const rest = html.slice(re.lastIndex);
      const close = new RegExp(`</${tag}\\s*>`, 'i').exec(rest);
      inner = close ? rest.slice(0, close.index) : '';
    }
    out.push({ tag, a: attrs(m[2]), raw: inner, inner: clean(inner.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')) });
  }
  return out;
}

const isHidden = (e) => 'hidden' in e.a || e.a['aria-hidden'] === 'true' || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(e.a.style || '');

function hexToRgb(c) {
  const v = String(c || '').trim().toLowerCase();
  const named = { white: '#ffffff', black: '#000000' };
  const hex = named[v] || v;
  const m3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(hex);
  const m6 = /^#([0-9a-f]{6})$/.exec(hex);
  if (m3) return [0, 1, 2].map((i) => parseInt(m3[i + 1] + m3[i + 1], 16));
  if (m6) return [0, 2, 4].map((i) => parseInt(m6[1].slice(i, i + 2), 16));
  return null;
}
const lum = ([r, g, b]) => {
  const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export function contrastRatio(fg, bg) {
  const a = hexToRgb(fg), b = hexToRgb(bg);
  if (!a || !b) return null;
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  const groups = w.match(/[aeiouy]+/g) || [];
  let n = groups.length;
  if (/e$/.test(w) && n > 1 && !/[^aeiou]le$/.test(w)) n -= 1;
  return Math.max(1, n);
}
export function fleschKincaidGrade(text) {
  const words = (text.match(/[A-Za-z][A-Za-z'-]*/g) || []);
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) || []).length);
  if (words.length < 30) return null;
  const syl = words.reduce((s, w) => s + syllables(w), 0);
  return 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
}

function parseStructure(html) {
  const empty = { controls: [], findings: [], counts: {} };
  if (!html) return empty;
  const els = elements(html.slice(0, MAX_HTML));
  const labelFor = {};
  let wrappedFields = 0;
  for (const e of els) {
    if (e.tag === 'label') {
      if (e.a.for) labelFor[e.a.for] = e.inner;
      wrappedFields += (e.raw.match(/<(input|select|textarea)\b/gi) || []).length;
    }
  }

  const allControls = els
    .filter((e) => e.tag === 'button' || e.tag === 'a' || (e.tag === 'input' && /^(submit|button)$/i.test(e.a.type || '')) || /^button$/i.test(e.a.role || ''))
    .map((e) => ({
      label: clean(e.a['aria-label'] || e.a.value || e.inner || e.a.title || ''),
      tag: e.tag,
      style: (e.a.style || '').toLowerCase(),
      hidden: isHidden(e),
      disabled: 'disabled' in e.a,
    }));
  const controls = allControls.filter((c) => c.label);
  const unnamed = allControls.filter((c) => !c.label && !c.hidden);

  const findings = [];
  const accept = controls.filter((c) => /\b(accept|allow|agree|enable|i agree|yes)\b/i.test(c.label) && !/\b(reject|decline|deny|refuse|no thanks|do not)\b/i.test(c.label));
  const reject = controls.filter((c) => /\b(reject|decline|deny|refuse|necessary only|essential only|do not allow|no thanks)\b/i.test(c.label));
  if (accept.length && !reject.length) {
    findings.push({
      pattern_id: 'choice_set_imbalance', name: 'Consent choice-set imbalance', category: 'Choice-set analysis', severity: 'high', confidence: 0.72,
      evidence: [`Found accept-style control: "${accept[0].label}"`, `No clearly labelled reject/decline/necessary-only control found among ${controls.length} named controls.`],
      detection_method: 'structural-choice-set', review_status: 'requires_manual_review',
      recommendation: 'Provide a clear, equally discoverable reject option alongside accept.',
    });
  } else if (accept.length && reject.length) {
    const a = accept[0], r = reject[0];
    const prominent = /background\s*:\s*(#|rgb)|font-weight\s*:\s*(bold|[6-9]00)|font-size\s*:\s*(1[6-9]|[2-9]\d)/.test(a.style);
    const muted = /opacity\s*:\s*0\.[0-6]|color\s*:\s*(#aaa|#bbb|gray|grey)|font-size\s*:\s*(8|9|10|11|12)px/.test(r.style);
    if (prominent && muted) findings.push({
      pattern_id: 'visual_choice_asymmetry', name: 'Possible visual choice asymmetry', category: 'Choice-set analysis', severity: 'medium', confidence: 0.62,
      evidence: [`Accept control style: ${clean(a.style)}`, `Reject control style: ${clean(r.style)}`],
      detection_method: 'inline-style-heuristic', review_status: 'requires_manual_review',
      recommendation: 'Use comparable visual prominence, size and contrast for accept and reject choices.',
    });
  }

  const hiddenRefusal = allControls.find((c) => c.hidden && /\b(reject|decline|deny|refuse|necessary only|essential only)\b/i.test(c.label));
  if (hiddenRefusal) findings.push({
    pattern_id: 'hidden_refusal_control', name: 'Hidden refusal control', category: 'Choice-set analysis', severity: 'high', confidence: 0.82,
    evidence: [`Refusal control is hidden: "${hiddenRefusal.label}"`], detection_method: 'dom-visibility-attribute', review_status: 'structurally_observed',
    recommendation: 'Make refusal controls visible and reachable by keyboard and screen readers wherever consent is requested.',
  });

  const checked = els.filter((e) => e.tag === 'input' && /^checkbox$/i.test(e.a.type || '') && 'checked' in e.a);
  for (const el of checked) {
    const label = clean(labelFor[el.a.id] || el.a['aria-label'] || el.a.name || el.a.id || '');
    if (/(marketing|newsletter|promotional|advertising|analytics|tracking|partner|third.?party|cookie)/i.test(label)) findings.push({
      pattern_id: 'preticked', name: 'Preselected optional consent', category: 'Privacy', severity: 'high', confidence: 0.76,
      evidence: [`Checked checkbox associated with: "${label || 'unlabelled control'}"`], detection_method: 'dom-checkbox-state', review_status: 'structurally_observed',
      recommendation: 'Leave optional marketing, analytics and tracking choices off until the user actively opts in.',
    });
  }

  // Accessibility: images without alt text (an explicit empty alt="" is allowed for decorative images).
  const images = els.filter((e) => e.tag === 'img');
  const noAlt = images.filter((i) => !('alt' in i.a));
  if (noAlt.length) findings.push({
    pattern_id: 'image_alt', name: 'Images without alt attribute', category: 'Accessibility', severity: 'medium', confidence: 0.9,
    evidence: [`${noAlt.length} of ${images.length} image(s) have no alt attribute.`], detection_method: 'dom-attribute', review_status: 'structurally_observed',
    recommendation: 'Give informative images a short alt description; use alt="" only for purely decorative images.',
  });

  // Accessibility: controls with no accessible name (screen readers announce them as "button" or "link" only).
  if (unnamed.length) findings.push({
    pattern_id: 'unnamed_controls', name: 'Controls without accessible names', category: 'Accessibility', severity: 'high', confidence: 0.85,
    evidence: [`${unnamed.length} button/link control(s) have no visible text, aria-label or title.`], detection_method: 'dom-accessible-name', review_status: 'structurally_observed',
    recommendation: 'Add visible text or an aria-label that says what the control does.',
  });

  // Accessibility: form fields without a programmatic label.
  const fields = els.filter((e) => (e.tag === 'input' && !/^(hidden|submit|button|reset|image|checkbox|radio)$/i.test(e.a.type || 'text')) || e.tag === 'select' || e.tag === 'textarea');
  const unlabelled = fields.filter((f) => !isHidden(f) && !f.a['aria-label'] && !f.a['aria-labelledby'] && !(f.a.id && labelFor[f.a.id]));
  const unlabelledCount = Math.max(0, unlabelled.length - wrappedFields);
  if (unlabelledCount) findings.push({
    pattern_id: 'missing_labels', name: 'Form fields without labels', category: 'Accessibility', severity: 'high', confidence: 0.8,
    evidence: [`${unlabelledCount} form field(s) have no associated <label>, aria-label or aria-labelledby.`], detection_method: 'dom-label-association', review_status: 'structurally_observed',
    recommendation: 'Associate every field with a visible <label>. Placeholder text is not a substitute for a label.',
  });

  // Accessibility: text contrast on the same element (WCAG 2.x AA threshold 4.5:1 for body text).
  const lowContrast = [];
  let pairs = 0;
  for (const e of els) {
    const style = e.a.style || '';
    const fg = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(style)?.[1];
    const bg = /background(?:-color)?\s*:\s*([^;]+)/i.exec(style)?.[1];
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg.trim(), bg.trim());
    if (ratio == null) continue;
    pairs++;
    if (ratio < 4.5) lowContrast.push(`${e.tag} "${e.inner.slice(0, 40) || '(no text)'}": ${ratio.toFixed(2)}:1`);
  }
  if (lowContrast.length) findings.push({
    pattern_id: 'low_contrast', name: 'Low text contrast', category: 'Accessibility', severity: 'medium', confidence: 0.85,
    evidence: lowContrast.slice(0, 5), detection_method: 'inline-style-wcag-ratio', review_status: 'structurally_observed',
    recommendation: 'Raise contrast to at least 4.5:1 for body text (3:1 for large text). Verify against the rendered page, since CSS classes are not evaluated.',
  });

  // Accessibility: tiny interactive text.
  const small = els.filter((e) => (e.tag === 'button' || e.tag === 'a') && /font-size\s*:\s*([0-9.]+)px/i.test(e.a.style || '') && parseFloat(/font-size\s*:\s*([0-9.]+)px/i.exec(e.a.style)[1]) < 12);
  if (small.length) findings.push({
    pattern_id: 'small_text', name: 'Tiny interactive text', category: 'Accessibility', severity: 'low', confidence: 0.7,
    evidence: [`${small.length} control(s) set below 12px font size: "${small[0].inner.slice(0, 40)}"`], detection_method: 'inline-style-heuristic', review_status: 'structurally_observed',
    recommendation: 'Use at least 12px (preferably 16px) for interactive text and ensure targets are at least 24×24 CSS px.',
  });

  const forms = els.filter((e) => e.tag === 'form').length;
  return {
    controls, findings,
    counts: {
      controls: allControls.length, forms, images: images.length, images_without_alt: noAlt.length,
      checked_optional: checked.length, unnamed_controls: unnamed.length, unlabelled_fields: unlabelledCount,
      contrast_pairs_checked: pairs, low_contrast_pairs: lowContrast.length,
    },
  };
}

export function scanContent({ url = '', text = '', html = '' } = {}) {
  const markup = String(html || '');
  let body = String(text || '');
  if (!body && markup) body = clean(markup.replace(/<(script|style|noscript|template)[\s\S]*?<\/\1>/gi, ' '));
  const findings = [];
  for (const p of PATTERNS) {
    const evidence = [];
    for (const re of p.text || []) { const m = body.match(re); if (m) evidence.push(clean(m[0])); }
    if (evidence.length) findings.push({
      pattern_id: p.id, name: p.name, category: p.category, severity: p.severity,
      confidence: +Math.min(0.9, 0.52 + 0.16 * (evidence.length - 1)).toFixed(2),
      evidence: evidence.slice(0, 5), detection_method: 'local-text-rule', review_status: 'potential_finding', recommendation: p.description,
    });
  }

  const structure = parseStructure(markup);
  findings.push(...structure.findings);

  // Reading-level check on the visible text (complex language excludes people with reading difficulties).
  const grade = fleschKincaidGrade(body);
  if (grade != null && grade > 12) findings.push({
    pattern_id: 'complex_language', name: 'Complex language', category: 'Accessibility', severity: 'low', confidence: 0.6,
    evidence: [`Estimated reading grade ${grade.toFixed(1)} (Flesch-Kincaid). Plain-language target is about grade 8.`],
    detection_method: 'readability-formula', review_status: 'potential_finding',
    recommendation: 'Rewrite consent, pricing and cancellation text in short sentences with common words.',
  });

  const sub = { manipulation: 100, transparency: 100, user_control: 100, accessibility: 100, security: 100 };
  const weightOf = (f) => PATTERNS.find((x) => x.id === f.pattern_id)?.weight ?? ACC_WEIGHT[f.pattern_id] ?? DEFAULT_WEIGHT[f.severity || 'medium'];
  for (const f of findings) {
    const key = SUB_FOR[f.pattern_id] || (f.category === 'Choice-set analysis' ? 'user_control' : 'manipulation');
    sub[key] = Math.max(0, sub[key] - weightOf(f) * SEV_FACTOR[f.severity || 'medium'] * (f.confidence || 0.5));
  }
  if (/^http:\/\//i.test(url)) sub.security -= 35;
  if (/\b(login|verify|secure)[-.]?[a-z0-9-]*\.(xyz|top|click|info)\b/i.test(url)) sub.security -= 25;
  for (const k in sub) sub[k] = Math.round(Math.max(0, Math.min(100, sub[k])));

  const penalty = findings.reduce((s, f) => s + weightOf(f) * SEV_FACTOR[f.severity || 'medium'] * (f.confidence || 0.5), 0);
  const trust = Math.round(Math.max(0, Math.min(100, 100 - penalty)));
  const counts = { ...structure.counts, reading_grade: grade == null ? null : +grade.toFixed(1) };

  return {
    url, scanned_at: new Date().toISOString(), source: 'scarlet-local-rules',
    trust_score: trust, grade: trust >= 70 ? 'green' : trust >= 45 ? 'amber' : 'red',
    sub_scores: sub, findings,
    choice_set: { controls: structure.counts.controls || 0, findings: findings.filter((f) => f.category === 'Choice-set analysis').length },
    page_inventory: counts,
    limitations: [
      'Only the text and HTML supplied to SCARLET were inspected.',
      'No browser journey or network activity was observed in local paste mode.',
      'CSS classes, external stylesheets and JavaScript-rendered content are not evaluated; contrast checks cover inline styles only.',
      'Wrapping <label> elements are matched approximately.',
      'Heuristic findings require human review. Accessibility findings are not a WCAG conformance audit.',
    ],
    disclaimer: 'Automated heuristic analysis, not legal advice, a WCAG conformance audit or proof of intent. Verify findings against the live user journey with assistive technology.',
  };
}
