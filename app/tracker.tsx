import Link from 'next/link';
import { localeConfig, localizedPledgeText, type Locale } from './i18n/messages';
import { parliamentaryTerms, pledges } from './pledges';
import { PledgeList } from './pledge-list';
import { contributionLinks } from './contribution-links';
import { TrackerHeader } from './tracker-header';

export function Tracker({ locale }: { locale: Locale }) {
  const { messages } = localeConfig(locale);
  const records = pledges.map(pledge => ({
    pledge,
    title: localizedPledgeText(pledge, locale, 'title'),
    detail: localizedPledgeText(pledge, locale, 'detail'),
  }));
  const links = contributionLinks();

  return (
    <>
      <TrackerHeader locale={locale} />
      <main className="wrap tracker-main">
        <PledgeList records={records} parliamentaryTerms={parliamentaryTerms} locale={locale} messages={messages} />
      </main>
      <footer>
        <div className="wrap tracker-footer">
          <p>{messages.scope}</p>
          <nav aria-label={messages.footerLinks} className="footer-links">
            <Link href="/methodology/" hrefLang="en">{messages.methodology}</Link>
            <a href={links.github}>{messages.githubRepository}</a>
            <a href={links.evidence}>{messages.submitEvidence}</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
