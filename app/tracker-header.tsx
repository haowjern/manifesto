import Link from 'next/link';
import { enabledLocales, localeConfig, localePath, updateHistoryPath, type Locale } from './i18n/messages';
import { LanguageSelector } from './ui/language-selector';

export function TrackerHeader({ locale, page = 'tracker' }: {
  locale: Locale;
  page?: 'tracker' | 'methodology' | 'updates';
}) {
  const { messages } = localeConfig(locale);

  return (
    <header>
      <div className="wrap tracker-header">
        <div className="tracker-header-controls">
          <Link className="return-link" href={updateHistoryPath(locale)} prefetch={false}
            aria-current={page === 'updates' ? 'page' : undefined}>{messages.updateHistory}</Link>
          <LanguageSelector locale={locale} locales={enabledLocales} label={messages.language}
            inUpdateHistory={page === 'updates'} />
        </div>
        {page === 'tracker'
          ? <h1>{messages.title}</h1>
          : <Link className="tracker-brand" href={localePath(locale)}>{messages.title}</Link>}
        <p>{messages.description}</p>
      </div>
    </header>
  );
}
