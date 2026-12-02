import Link from 'next/link';
import { contributionLinks } from '../../contribution-links';
import { defaultLocale, localeConfig } from '../../i18n/messages';
import type { PledgeStatus } from '../../pledges';
import { trackerMetadata } from '../../seo';

const { messages } = localeConfig(defaultLocale);
const description = 'What OpenManifesto covers, how it assesses campaign promises, and how to flag a correction.';

export const metadata = trackerMetadata(defaultLocale, false, {
  path: '/methodology/',
  title: `${messages.methodology} | ${messages.title}`,
  description,
});

const ratings = {
  Met: 'The evidence shows the full pledge was delivered by the date assessed.',
  'Partly met': 'The evidence shows that a substantive part was delivered.',
  'In progress': 'The evidence shows work underway and the deadline is ahead or unspecified.',
  'Not met': 'The evidence shows the promised action or result was absent at the deadline or explicitly abandoned.',
  'Not met by the deadline': 'The promised action or result was absent at the stated deadline. Any later delivery appears in the timeline.',
  'Insufficient evidence': 'The available evidence cannot establish an outcome.',
  'Awaiting review': 'The pledge is listed and its evidence review is pending.',
} satisfies Record<PledgeStatus, string>;

export default function Methodology() {
  const links = contributionLinks();

  return (
    <>
      <header><div className="wrap"><h1>{messages.methodology}</h1></div></header>
      <main className="wrap methodology">
        <Link className="return-link" href="/">{messages.backToTracker}</Link>
        <h2>What we cover</h2>
        <p>We track independently checkable commitments from Malaysia’s federal election manifestos. Each pledge identifies who made it and cites the original passage. Repeated commitments from the same manifesto share a record. Reviewed pledges also record who was responsible for delivery and what evidence would establish completion.</p>
        <p>We reviewed all 39 policy sections of Pakatan Harapan’s English GE15 manifesto. See the <a href={`${links.github}/blob/HEAD/ge15-pakatan-harapan.md`}>GE15 manifesto checklist</a> for section-by-section coverage and the counting rules.</p>
        <h2>How we assess delivery</h2>
        <p>We compare dated sources with the original pledge and its deadline. Budgets, laws, and government announcements can provide evidence of progress. Each is assessed according to what it establishes. We rate promises at their deadline, or at the latest review if the deadline is ahead or unspecified, and document later developments in the same timeline.</p>
        <h2>What the ratings mean</h2>
        <dl>
          {(Object.keys(ratings) as PledgeStatus[]).map(status => (
            <div key={status}><dt>{messages.statuses[status]}</dt><dd>{ratings[status]}</dd></div>
          ))}
        </dl>
        <h2>Suggest a correction</h2>
        <p>Include the pledge ID or title, a public source, the date if known, and what the source shows.</p>
        <a className="return-link" href={links.evidence}>{messages.submitEvidence}</a>
        <h2>Reuse and licensing</h2>
        <p>The app code uses the <a href="https://opensource.org/license/mit">MIT License</a>. Original tracker content uses <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Credit OpenManifesto contributors, link to the original record and license, and indicate changes. Third-party sources retain their own terms.</p>
      </main>
    </>
  );
}
