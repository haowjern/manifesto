import Link from 'next/link';
import { enabledLocales, localeConfig, localeNames, localePath, type Locale } from './i18n/messages';
import { pledges } from './pledges';
import { PledgeList } from './pledge-list';
import { contributionLinks } from './contribution-links';

export function Tracker({ locale }: { locale: Locale }) {
  const { messages, pledges: translations } = localeConfig(locale);
  const records = pledges.map(pledge => ({
    pledge,
    translation: translations?.[pledge.id],
  }));
  const links = contributionLinks();

  return (
    <>
      <header>
        <div className="wrap">
          {enabledLocales.length > 1 && (
            <nav aria-label={messages.language} className="languages">
              {enabledLocales.map(language => (
                <Link key={language} href={localePath(language)} lang={language}
                  hrefLang={language} aria-current={language === locale ? 'page' : undefined}>
                  {localeNames[language]}
                </Link>
              ))}
            </nav>
          )}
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
