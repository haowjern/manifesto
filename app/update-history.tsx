import Link from 'next/link';
import { localeConfig, localePath, updateHistoryPath, type Locale } from './i18n/messages';
import { pledges } from './pledges';
import { pledgeUpdates, type PledgeUpdate } from './pledge-updates';
import { trackerMetadata } from './seo';
import { TrackerHeader } from './tracker-header';

const publicPledgeIds = new Set(pledges.map(pledge => pledge.id));

export function updateHistoryMetadata(locale: Locale, englishAlias = false) {
  const { messages } = localeConfig(locale);
  return trackerMetadata(locale, englishAlias, {
    path: updateHistoryPath(locale),
    title: `${messages.updateHistory} | ${messages.title}`,
    description: messages.updateHistoryDescription,
  });
}

function UpdateList({ updates, locale }: { updates: readonly PledgeUpdate[]; locale: Locale }) {
  const { messages } = localeConfig(locale);
  const dateLocale = locale === 'en' ? 'en-GB' : locale;
  const timeZone = 'Asia/Kuala_Lumpur';
  const formatDate = new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium', timeZone });
  const formatTime = new Intl.DateTimeFormat(dateLocale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });
  const home = (process.env.PAGES_BASE_PATH ?? '') + localePath(locale);

  return (
    <ol className="update-list" role="list">
      {updates.map(({ id, publishedOn, title, language, kind, rating, pledgeId, evidenceAdded }) => (
        <li key={id} id={`update-${id}`}>
          <time dateTime={publishedOn}>
            {`${formatDate.format(Date.parse(publishedOn))} · ${formatTime.format(Date.parse(publishedOn))}`}
          </time>
          <div className="update-copy">
            {publicPledgeIds.has(pledgeId)
              ? <a className="update-link" lang={language} href={`${home}#${pledgeId}`}>{title}</a>
              : <span lang={language}>{title}</span>}
            {(kind !== 'edited' || (!rating && !evidenceAdded.length)) &&
              <span className="update-note">{messages.updateKinds[kind]}</span>}
            {evidenceAdded.length > 0 && (
              <div className="update-evidence">
                <strong className="update-note">{messages.newEvidence}</strong>
                {evidenceAdded.length === 1
                  ? <p lang={language}>{evidenceAdded[0]}</p>
                  : <ul lang={language}>{evidenceAdded.map((summary, index) => <li key={index}>{summary}</li>)}</ul>}
              </div>
            )}
            {rating && <span className="update-note">{messages.ratingChange
              .replace('{from}', messages.statuses[rating.from])
              .replace('{to}', messages.statuses[rating.to])}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function UpdateHistory({ locale }: { locale: Locale }) {
  const { messages } = localeConfig(locale);

  return (
    <>
      <TrackerHeader locale={locale} page="updates" />
      <main className="wrap tracker-info-page update-history">
        <Link className="return-link" href={localePath(locale)}>{messages.backToTracker}</Link>
        <h1>{messages.updateHistory}</h1>
        <p>{messages.updateHistoryDescription}</p>
        {pledgeUpdates.length
          ? <UpdateList updates={pledgeUpdates} locale={locale} />
          : <p>{messages.noUpdates}</p>}
      </main>
    </>
  );
}
