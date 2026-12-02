import Link from 'next/link';
import { enabledLocales, localeConfig, localizedPledgeText, type Locale } from './i18n/messages';
import { pledges } from './pledges';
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
          <LanguageSelector locale={locale} locales={enabledLocales} label={messages.language} />
          <h1>{messages.title}</h1>
          <p>{messages.description}</p>
        </div>
      </header>
      <main className="wrap">
        <PledgeList records={records} locale={locale} messages={messages} />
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
