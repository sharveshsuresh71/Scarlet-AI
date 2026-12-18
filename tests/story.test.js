import test from 'node:test';
import assert from 'node:assert/strict';
import { storyFromReport } from '../out/lib/story.js';

const report = {
  url: 'https://shop.example', trust_score: 38,
  findings: [
    { name: 'False urgency', pattern_id: 'urgency', severity: 'high', confidence: 0.8, evidence: ['Only 2 left in stock'], recommendation: 'Remove the timer unless it is real.' },
    { name: 'Preselected optional consent', pattern_id: 'preticked', category: 'Privacy', severity: 'high', confidence: 0.76, evidence: ['Checked checkbox associated with: "marketing emails"'], recommendation: 'Leave optional choices off.' }
  ],
  page_inventory: { unnamed_controls: 2, unlabelled_fields: 1, low_contrast_pairs: 1, images_without_alt: 0, reading_grade: 14.2 }
};

test('returns null without a report', () => {
  assert.equal(storyFromReport(null), null);
});

test('quotes the triggering evidence instead of inventing text', () => {
  const s = storyFromReport(report);
  const text = JSON.stringify(s);
  assert.ok(text.includes('Only 2 left in stock'));
  assert.ok(text.includes('marketing emails'));
});

test('states the trust score and that it is not a verdict', () => {
  const s = storyFromReport(report);
  const opening = s.sections[0].paragraphs.join(' ');
  assert.ok(opening.includes('38 out of 100'));
  assert.ok(/not a verdict/.test(opening));
});

test('turns accessibility counts into plain sentences only when they are non-zero', () => {
  const s = storyFromReport(report);
  const access = s.sections.find((x) => x.label === 'Access').paragraphs.join(' ');
  assert.ok(access.includes('2 buttons and links'));
  assert.ok(access.includes('grade 14.2'));
  assert.ok(!access.includes('alternative text'));
});

test('an empty report says so without claiming the page is clean', () => {
  const s = storyFromReport({ findings: [], page_inventory: {}, trust_score: 100 });
  assert.equal(s.headline, 'No pressure points in this text');
  assert.ok(/not the same as a clean page/.test(s.sections[0].paragraphs[0]));
});
