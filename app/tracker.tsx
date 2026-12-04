import Link from 'next/link';
import { enabledLocales, localeConfig, localizedPledgeText, updateHistoryPath, type Locale } from './i18n/messages';
import { parliamentaryTerms, pledges } from './pledges';
import { PledgeList } from './pledge-list';
import { contributionLinks } from './contribution-links';
import { LanguageSelector } from './ui/language-selector';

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
      <header>
        <div className="wrap tracker-header">
          <div className="tracker-header-controls">
            <Link className="return-link" href={updateHistoryPath(locale)} prefetch={false}>{messages.updateHistory}</Link>
            <LanguageSelector locale={locale} locales={enabledLocales} label={messages.language} />
          </div>
          <h1>{messages.title}</h1>
          <p>{messages.description}</p>
        </div>
      </header>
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
