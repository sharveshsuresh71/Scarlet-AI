import test from 'node:test';
import assert from 'node:assert/strict';
import { scanContent, contrastRatio, fleschKincaidGrade } from '../out/lib/scan.js';

const ids = (r) => r.findings.map((f) => f.pattern_id);

test('detects urgency with an evidence excerpt', () => {
  const r = scanContent({ text: 'Hurry! Only 2 left in stock. Offer ends tonight.' });
  const f = r.findings.find((x) => x.pattern_id === 'urgency');
  assert.ok(f); assert.ok(f.evidence.length); assert.equal(f.review_status, 'potential_finding');
});

test('detects hidden fees and forced continuity', () => {
  const r = scanContent({ text: 'A service fee is added at checkout. Your free trial will automatically renew and you will be charged.' });
  assert.ok(ids(r).includes('hidden_costs'));
  assert.ok(ids(r).includes('forced_continuity'));
});

test('returns bounded trust and sub-scores', () => {
  const r = scanContent({ text: 'Create an account to continue. To cancel, please call support.' });
  assert.ok(r.trust_score >= 0 && r.trust_score <= 100);
  for (const v of Object.values(r.sub_scores)) assert.ok(v >= 0 && v <= 100);
});

test('does not call a no-hit result proof of safety', () => {
  const r = scanContent({ text: 'A plain product description.' });
  assert.equal(r.findings.filter((f) => f.pattern_id !== 'complex_language').length, 0);
  assert.ok(r.limitations.length > 0);
});

test('URL-only scan does not pretend it fetched a page', () => {
  const r = scanContent({ url: 'https://example.com' });
  assert.equal(r.findings.length, 0);
  assert.equal(r.url, 'https://example.com');
});

test('accept button without reject is flagged (regression: no longer matches any "allow" word)', () => {
  const html = '<button>Accept all cookies</button><p>We will allow you to manage later.</p>';
  assert.ok(ids(scanContent({ html })).includes('choice_set_imbalance'));
});

test('balanced accept and reject is not flagged as imbalance', () => {
  const html = '<button>Accept all</button><button>Reject all</button>';
  assert.ok(!ids(scanContent({ html })).includes('choice_set_imbalance'));
});

test('hidden refusal control is detected', () => {
  const html = '<button>Accept</button><button style="display:none">Reject all</button>';
  assert.ok(ids(scanContent({ html })).includes('hidden_refusal_control'));
});

test('preselected marketing checkbox is detected', () => {
  const html = '<label for="m">Send me marketing emails</label><input type="checkbox" id="m" checked>';
  assert.ok(ids(scanContent({ html })).includes('preticked'));
});

test('images without alt are flagged; alt="" counts as decorative and is allowed', () => {
  assert.ok(ids(scanContent({ html: '<img src="a.png"><img src="b.png">' })).includes('image_alt'));
  assert.ok(!ids(scanContent({ html: '<img src="a.png" alt="">' })).includes('image_alt'));
});

test('controls with no accessible name are flagged', () => {
  assert.ok(ids(scanContent({ html: '<button></button>' })).includes('unnamed_controls'));
  assert.ok(!ids(scanContent({ html: '<button aria-label="Close">×</button>' })).includes('unnamed_controls'));
});

test('unlabelled form fields are flagged; labelled ones are not', () => {
  assert.ok(ids(scanContent({ html: '<form><input type="text" name="x"></form>' })).includes('missing_labels'));
  assert.ok(!ids(scanContent({ html: '<label for="x">Name</label><input type="text" id="x">' })).includes('missing_labels'));
});

test('low contrast inline text is flagged with a computed ratio', () => {
  const html = '<p style="color:#aaaaaa; background-color:#ffffff">Read this</p>';
  const r = scanContent({ html });
  const f = r.findings.find((x) => x.pattern_id === 'low_contrast');
  assert.ok(f);
  assert.match(f.evidence[0], /:1$/);
});

test('contrastRatio matches WCAG reference values', () => {
  assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01);
  assert.equal(contrastRatio('not-a-color', '#fff'), null);
});

test('complex consent text is flagged by reading level', () => {
  const dense = 'Notwithstanding the aforementioned contractual interdependencies, the subscriber acknowledges that organizational reconciliation procedures necessitate comprehensive administrative verification. '.repeat(3);
  assert.ok(fleschKincaidGrade(dense) > 12);
  assert.ok(ids(scanContent({ text: dense })).includes('complex_language'));
});

test('limitations state that contrast and CSS are not fully evaluated', () => {
  const r = scanContent({ text: 'Plain.' });
  assert.ok(r.limitations.some((l) => /CSS/.test(l)));
});
