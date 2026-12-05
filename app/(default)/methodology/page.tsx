import Link from 'next/link';
import { contributionLinks } from '../../contribution-links';
import { defaultLocale, localeConfig } from '../../i18n/messages';
import type { PledgeStatus } from '../../pledges';
import { trackerMetadata } from '../../seo';
import { TrackerHeader } from '../../tracker-header';

const { messages } = localeConfig(defaultLocale);
const description = 'What OpenManifesto covers, how it assesses campaign promises, and how to flag a correction.';

export const metadata = trackerMetadata(defaultLocale, false, {
  path: '/methodology/',
  title: `${messages.methodology} | ${messages.title}`,
  description,
});

const ratings = {
  Fulfilled: 'The evidence shows the full pledge was delivered by the date assessed.',
  'In progress': 'The evidence shows work underway or partial delivery, and the deadline is ahead or unspecified.',
  'Not started': 'The review found no verified work on the specific pledge, and the deadline is ahead or unspecified.',
  'Partially fulfilled': 'A meaningful part was delivered and the remainder missed its deadline or was dropped.',
  Unfulfilled: 'The deadline passed or the pledge was explicitly abandoned without meaningful delivery.',
} satisfies Record<PledgeStatus, string>;

export default function Methodology() {
  const links = contributionLinks();

  return (
    <>
      <TrackerHeader locale={defaultLocale} page="methodology" />
      <main className="wrap tracker-info-page">
        <Link className="return-link" href="/">{messages.backToTracker}</Link>
        <h1>{messages.methodology}</h1>
        <div className="methodology">
          <h2>What we cover</h2>
          <p>We track independently checkable commitments from Malaysia’s federal election manifestos. Each pledge identifies who made it, cites the original passage and explains what evidence would establish delivery. Repeated commitments from the same manifesto share a record.</p>
          <p>The GE15 coverage checklists map all 39 policy sections in <a href={`${links.github}/blob/HEAD/ge15-pakatan-harapan.md`}>Pakatan Harapan’s manifesto</a> and all 99 numbered offers in <a href={`${links.github}/blob/HEAD/ge15-barisan-nasional.md`}>Barisan Nasional’s PADU manifesto</a> to the pledges shown here.</p>
          <h2>What counts as evidence</h2>
          <p>Evidence is a publicly checkable source tied to a date or period that supports a specific claim about a pledge. A bill can show that a change was proposed. A Gazette notice can show when it took effect. A promise about real-world results needs evidence of those results.</p>
          <p>We mark a pledge fulfilled when the evidence covers all material parts of the promise. Where coverage is limited, the timeline explains what the sources establish and what remains unclear.</p>
          <h2>How we assess delivery</h2>
          <p>We compare the evidence with the original pledge and its deadline. We rate promises at their deadline, or at the latest review if the deadline is ahead or unspecified, and document later developments in the same timeline.</p>
          <p>The timeline can show when the manifesto was published and when the relevant government took office. A deadline comes from the pledge itself. When a term ends, we can assess delivery during that term where the evidence supports a finding.</p>
          <p>A year marked “No relevant update found” means we checked the sources linked in that entry for developments on the specific pledge. A year without an entry has no documented review in the timeline.</p>
          <p>A one-off pledge has a defined outcome. A recurring pledge is assessed period by period. Its timeline shows what was upheld, what fell short and where evidence is missing.</p>
          <p>The election summary groups promises by who made them. The ratings track delivery of the original manifesto commitments. Where sources establish coalition backing or a compromise, we explain it on the pledge.</p>
          <h2>What the ratings mean</h2>
          <dl>
            {(Object.keys(ratings) as PledgeStatus[]).map(status => (
              <div key={status}><dt>{messages.statuses[status]}</dt><dd>{ratings[status]}</dd></div>
            ))}
          </dl>
          <p>Every indexed pledge in the tracker has a rating. When a review finds no verified work on a pledge, its timeline records relevant findings and their limits. A later review can change the rating when new evidence becomes available.</p>
          <h2>Suggest a correction</h2>
          <p>Include the pledge ID or title, a public source, the date if known, and what the source shows.</p>
          <a className="return-link" href={links.evidence}>{messages.submitEvidence}</a>
          <h2>Reuse and licensing</h2>
          <p>The app code uses the <a href="https://opensource.org/license/mit">MIT License</a>. Original tracker content uses <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Credit OpenManifesto contributors, link to the original record and license, and indicate changes. Third-party sources retain their own terms.</p>
        </div>
      </main>
    </>
  );
}
