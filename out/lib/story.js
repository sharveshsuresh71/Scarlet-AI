// Evidence story: turns a SCARLET report into plain-language prose.
// It uses only fields already in the report. It never adds claims the evidence does not support.

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const pct = (c) => `${Math.round((Number(c) || 0) * 100)}%`;
const lowerFirst = (s) => String(s || '').replace(/^./, (c) => c.toLowerCase());
const sentence = (s) => { const t = String(s || '').trim(); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function storyFromReport(r) {
  if (!r) return null;
  const findings = Array.isArray(r.findings) ? r.findings : [];
  const inv = r.page_inventory || {};
  const where = r.url ? `the page at ${r.url}` : 'the text you pasted';
  const sections = [];

  // Opening
  if (!findings.length) {
    sections.push({
      label: 'Opening',
      title: 'Nothing matched this text',
      paragraphs: [
        `SCARLET read ${where} and found no pressure patterns it knows how to recognise. That is not the same as a clean page. It means these rules did not see anything in the fragment you gave it, and the live journey may still behave differently.`
      ]
    });
  } else {
    const high = findings.filter((f) => f.severity === 'high').length;
    sections.push({
      label: 'Opening',
      title: `${plural(findings.length, 'moment')} where the design leans on the reader`,
      paragraphs: [
        `SCARLET read ${where} and flagged ${plural(findings.length, 'possible pressure point')}${high ? `, ${high} of them rated high severity` : ''}. The trust indicator is ${Number(r.trust_score) || 0} out of 100. That number is a rough guide built from these signals, not a verdict on the company or on anyone's intent.`
      ]
    });
  }

  // Pressure points, each quoting the text that triggered it
  const top = findings.slice(0, 3);
  if (top.length) {
    sections.push({
      label: 'Pressure',
      title: 'What the screen says',
      paragraphs: top.map((f, i) => {
        const quote = f.evidence?.[0] ? `The text reads “${f.evidence[0]}”. ` : '';
        const lead = i === 0 ? 'The clearest moment is' : 'Another moment is';
        return `${lead} a ${f.severity || 'medium'}-severity case of ${lowerFirst(f.name || f.pattern_id || 'an unclassified pattern')}. ${quote}${sentence(f.recommendation)} SCARLET's confidence in this signal is ${pct(f.confidence)}, so it is a lead to check rather than proof.`
      })
    });
  }

  // Choices: consent and the balance between yes and no
  const choice = findings.filter((f) => f.category === 'Choice-set analysis' || f.pattern_id === 'preticked');
  if (choice.length) {
    sections.push({
      label: 'Choices',
      title: 'Is saying no as easy as saying yes?',
      paragraphs: [
        `The choice controls are not balanced. ${choice.map((f) => sentence(f.evidence?.[0] || f.name)).join(' ')} A person who wants to decline should be able to do it with the same ease as agreeing, and should not have to search for the option.`
      ]
    });
  }

  // Access: what a person using assistive technology would meet
  const access = [];
  if (inv.unnamed_controls) access.push(`${plural(inv.unnamed_controls, 'button or link', 'buttons and links')} would be announced with no name, so a screen reader user would not know what it does`);
  if (inv.unlabelled_fields) access.push(`${plural(inv.unlabelled_fields, 'form field')} would have no label, so someone relying on speech would not know what to enter`);
  if (inv.low_contrast_pairs) access.push(`${plural(inv.low_contrast_pairs, 'text colour pair', 'text colour pairs')} fall below the recommended contrast ratio, which makes them hard to read in bright light or with low vision`);
  if (inv.images_without_alt) access.push(`${plural(inv.images_without_alt, 'image')} carry no alternative text`);
  if (inv.reading_grade && inv.reading_grade > 12) access.push(`the main text reads at about grade ${inv.reading_grade}, which is harder than most people expect from consent wording`);
  sections.push({
    label: 'Access',
    title: 'Who this is harder for',
    paragraphs: [
      access.length
        ? `Several barriers would affect people who use assistive technology or read slowly. In this fragment, ${access.join('; ')}.`
        : 'The accessibility checks found no clear barriers in this fragment. Confirm with a screen reader and keyboard on the live page, because these checks only read the markup you pasted.'
    ]
  });

  // Next step
  const first = top[0];
  sections.push({
    label: 'Next step',
    title: 'What to verify',
    paragraphs: [
      `Repeat the flow in a fresh session, capture each screen, and check every point above against the live page. ${first ? sentence(first.recommendation) : ''} Keep the evidence and the limitations together when you share this report.`
    ]
  });

  return {
    headline: findings.length ? `${plural(findings.length, 'pressure point')} in ${r.url || 'this text'}` : 'No pressure points in this text',
    sections
  };
}
