'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ParliamentaryTerm, PublishedPledge as Pledge } from './pledges';
import { defaultLocale, type Locale, type Messages, type localizedPledgeText } from './i18n/messages';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { NativeSelect } from './ui/native-select';
import { parseTimelineEntry, readTimelineMilestone, timelineSortDate } from './pledge-timeline';
import { normalizePledgeStatus, pledgeStatuses } from './pledge-status';

type LocalizedText = ReturnType<typeof localizedPledgeText>;
type PledgeRecord = { pledge: Pledge; title: LocalizedText; detail: LocalizedText };

function groupTopicRecords(records: PledgeRecord[], locale: Locale) {
  const bySubtopic = new Map<string, { label: string; records: PledgeRecord[] }>();
  const ungrouped: PledgeRecord[] = [];
  for (const record of records) {
    const code = record.pledge.capSubtopic;
    const { majorLabel, subtopicLabel } = record.pledge.cap;
    if (subtopicLabel === majorLabel) {
      ungrouped.push(record);
      continue;
    }
    const group = bySubtopic.get(code);
    if (group) group.records.push(record);
    else bySubtopic.set(code, { label: subtopicLabel, records: [record] });
  }

  const subtopics = [...bySubtopic].sort(([, a], [, b]) => {
    const otherFirst = Number(b.label === 'Other') - Number(a.label === 'Other');
    return otherFirst || a.label.localeCompare(b.label, locale);
  });
  return { subtopics, ungrouped };
}

type ElectionNavigation = {
  id: string;
  label: string;
  topics: { id: string; label: string }[];
};

function TopicNavigation({ elections, label }: { elections: ElectionNavigation[]; label: string }) {
  const [currentTopic, setCurrentTopic] = useState('');
  const topicIds = elections.flatMap(election => election.topics.map(topic => topic.id)).join(' ');

  useEffect(() => {
    const sections = topicIds.split(' ').flatMap(id => {
      const section = document.getElementById(id)?.closest('.pledge-topic');
      return section ? [{ id, section }] : [];
    });
    let frame = 0;
    function updateCurrentTopic() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const current = sections.find(({ section }) => {
          const { top, bottom } = section.getBoundingClientRect();
          return top <= 72 && bottom > 72;
        });
        setCurrentTopic(current?.id ?? '');
      });
    }
    const observer = new ResizeObserver(updateCurrentTopic);
    const results = document.getElementById('list');
    if (results) observer.observe(results);
    window.addEventListener('scroll', updateCurrentTopic, { passive: true });
    window.addEventListener('resize', updateCurrentTopic);
    updateCurrentTopic();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateCurrentTopic);
      window.removeEventListener('resize', updateCurrentTopic);
      window.cancelAnimationFrame(frame);
    };
  }, [topicIds]);

  function renderLinks(markCurrent = false) {
    return (
      <ul className="topic-navigation-links" role="list">
          {elections.map(election => (
            <li key={election.id}>
              <a className="topic-navigation-election" href={`#${election.id}`}>{election.label}</a>
              <ul className="topic-navigation-topics" role="list">
                {election.topics.map(topic => (
                  <li key={topic.id}>
                    <a href={`#${topic.id}`} aria-current={markCurrent && topic.id === currentTopic ? 'location' : undefined}>
                      {topic.label}
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      );
    }

    return (
      <nav className="topic-navigation" aria-label={label}>
        <div className="topic-navigation-desktop">
          {renderLinks(true)}
        </div>
        <details className="topic-navigation-mobile" onClick={event => {
          if (event.target instanceof HTMLAnchorElement
            && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            event.currentTarget.open = false;
          }
        }}>
          <summary>{label}</summary>
          {renderLinks()}
        </details>
      </nav>
    );
}

function inline(text: string, showSourceIcon = false): ReactNode[] {
    const tokens = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/[^)]+)\)/g;
    const parts: ReactNode[] = [];
    let position = 0;
    for (const match of text.matchAll(tokens)) {
      const { index } = match;
      parts.push(text.slice(position, index));
      parts.push(match[1]
        ? <strong key={index}>{match[1]}</strong>
        : <a key={index} href={match[3]}>
          <span>{match[2]}</span>
          {showSourceIcon && <ArrowUpRight size={14} aria-hidden="true" />}
        </a>);
      position = index + match[0].length;
    }
    parts.push(text.slice(position));
    return parts;
}

function writeTrackerUrl(params: Record<string, string>, fragment?: string) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (fragment !== undefined) url.hash = fragment;
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
}

function TimelineEntry({ date, dateTime, children, language, status, statusLabel }: {
    date?: string; dateTime?: string; children: ReactNode; language?: string;
    status?: Pledge['status']; statusLabel?: ReactNode;
}) {
    return (
      <li className={date ? 'timeline-entry timeline-entry-dated' : 'timeline-entry'} lang={language} data-status={status}>
        {(date || statusLabel) && (
          <div className="timeline-meta">
            {dateTime ? <time className="timeline-date" dateTime={dateTime}>{date}</time>
              : date && <div className="timeline-date">{date}</div>}
            {statusLabel}
          </div>
        )}
        <div className="timeline-update">{children}</div>
      </li>
    );
}

function EvidenceContent({ summary, citations }: ReturnType<typeof parseTimelineEntry>) {
    return (
      <>
        {summary && <p>{inline(summary)}</p>}
        {citations && <div className="timeline-sources">{inline(citations, true).filter(part => typeof part !== 'string')}</div>}
      </>
    );
}

function PledgeRow({ record, hidden, open, onToggle, messages, locale, grouped, showMaker }: {
    record: PledgeRecord; hidden: boolean; open: boolean; onToggle: () => void; messages: Messages; locale: Locale;
    grouped: boolean; showMaker: boolean;
}) {
    const { pledge, title, detail } = record;
    const TimelineHeading = grouped ? 'h5' : 'h4';
    const recurring = pledge.recurringReview;
    const lines = detail.text.split('\n').map(line => line.trim()).filter(Boolean);
    const notes = lines.filter(line => !line.startsWith('- '));
    const timeline = lines.filter(line => line.startsWith('- ')).reverse();
    const evidence = timeline.map(parseTimelineEntry);
    const periodsByEvidence = new Map<(typeof evidence)[number], NonNullable<Pledge['recurringReview']>['periods']>();
    for (const period of recurring?.periods ?? []) {
      const entry = evidence.find(item => item.citations?.includes(`](${period.source})`))
        ?? { date: String(period.year), summary: '', citations: undefined };
      if (!evidence.includes(entry)) evidence.push(entry);
      const periods = periodsByEvidence.get(entry) ?? [];
      if (!periods.some(existing => existing.source === period.source
        && existing.availability === period.availability && existing.coordination === period.coordination)) {
        periods.push(period);
      }
      periodsByEvidence.set(entry, periods);
    }
    const sourceLanguage = pledge.sources.find(item => item.language === locale)?.language
      ?? pledge.sources.find(item => item.language === defaultLocale)?.language
      ?? pledge.sources[0].language;
    const sources = pledge.sources.filter(source => source.language === sourceLanguage);
    const manifesto = pledge.manifesto;
    const government = manifesto?.government;
    const timelineDateFormat = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    });
    function formatDate(date: string) {
      const formatted = timelineDateFormat.format(new Date(date));
      return locale === 'en' ? formatted.replace(/\bSept\b/, 'Sep') : formatted;
    }
    function displayEvidenceDate(date?: string) {
      return detail.language === 'en' ? date?.replace(
        /\b(January|February|March|April|June|July|August|September|October|November|December)(?= \d{4}$)/,
        month => month.slice(0, 3),
      ) : date;
    }
    const manifestoLinks = sources.map(source => (
      <a key={source.url} lang={defaultLocale} hrefLang={source.language} href={source.url}>
        <span>{source.label}</span>
      </a>
    ));
    const datedEntries = [
      ...evidence.map(entry => ({ kind: 'evidence' as const, date: entry.date, entry, ...readTimelineMilestone(entry.summary) })),
      ...(government ? [{ kind: 'government' as const, date: government.tookOfficeOn, government }] : []),
      ...(manifesto ? [{ kind: 'manifesto' as const, date: manifesto.publishedOn }] : []),
    ].sort((a, b) => timelineSortDate(b.date) - timelineSortDate(a.date));
    const latestMilestone = datedEntries.filter(item => item.kind === 'evidence').find(item => item.status);
    const assessment = pledge.assessment;
    const timelineEntries = assessment && pledge.status !== 'Not started' && latestMilestone?.status !== pledge.status
      ? [{ kind: 'assessment' as const, date: assessment.asOf }, ...datedEntries]
        .sort((a, b) => timelineSortDate(b.date) - timelineSortDate(a.date))
      : datedEntries;

    function milestoneLabel(status: Pledge['status']) {
      return <span className="timeline-status" lang={locale}>{messages.statuses[status]}</span>;
    }


    return (
      <details id={pledge.id} hidden={hidden} open={open}>
        <summary onClick={event => {
          event.preventDefault();
          onToggle();
        }}>
          <span>
            <span className="title" lang={title.language}>{title.text}</span>
            {showMaker && <span className="pledge-maker">{pledge.pledgeMaker.name}</span>}
          </span>
          <span className="pledge-status" data-status={pledge.status}>{messages.statuses[pledge.status]}</span>
        </summary>
        <div className="detail">
          <dl className="pledge-details">
            <div>
              <dt>{messages.author}</dt>
              <dd>{pledge.pledgeMaker.name}</dd>
            </div>
            {pledge.responsible && (
              <div>
                <dt>{messages.responsible}</dt>
                <dd lang={pledge.language}>{pledge.responsible}</dd>
              </div>
            )}
            {pledge.coalitionContext && (
              <div>
                <dt>{messages.coalitionContext}</dt>
                <dd lang={pledge.language}>{pledge.coalitionContext.summary}{' '}
                  <a href={pledge.coalitionContext.source}>{messages.periodSource}</a>
                </dd>
              </div>
            )}
            {pledge.manifestoReason && (
              <div>
                <dt>{messages.manifestoReason}</dt>
                <dd lang={pledge.language}>{pledge.manifestoReason}</dd>
              </div>
            )}
            {pledge.deliveryTest && (
              <div>
                <dt>{messages.deliveryTest}</dt>
                <dd lang={pledge.language}>{pledge.deliveryTest}</dd>
              </div>
            )}
            {pledge.reviewProcess && (
              <div>
                <dt>{messages.reviewProcess}</dt>
                <dd lang={pledge.language}>{pledge.reviewProcess}</dd>
              </div>
            )}
          </dl>
          {!manifesto && <div className="timeline-sources">{manifestoLinks}</div>}
          {notes.map((line, index) => <p key={index} lang={detail.language}>{inline(line)}</p>)}
          {timelineEntries.length > 0 && (
            <section className="pledge-timeline" aria-labelledby={`${pledge.id}-timeline`}>
              <TimelineHeading id={`${pledge.id}-timeline`} className="timeline-heading">{messages.timeline}</TimelineHeading>
              <ol className="timeline" role="list">
                {timelineEntries.map((item, index) => {
                  if (item.kind === 'assessment') return (
                    <TimelineEntry key="assessment" date={item.date ? formatDate(item.date) : pledge.deadline}
                      dateTime={item.date} status={pledge.status} statusLabel={milestoneLabel(pledge.status)}>
                      <p>{messages.timelineAssessment}</p>
                    </TimelineEntry>
                  );
                  if (item.kind === 'government') return (
                    <TimelineEntry key={index} date={formatDate(item.date)} dateTime={item.date}>
                      <p>{messages.governmentTookOffice.replace('{government}', item.government.name)}</p>
                      <div className="timeline-sources"><a href={item.government.sourceUrl}>{messages.governmentStartSource}</a></div>
                    </TimelineEntry>
                  );
                  if (item.kind === 'manifesto') return (
                    <TimelineEntry key={index} date={formatDate(item.date)} dateTime={item.date}>
                      <p>{messages.pledgedInManifesto}</p>
                      <div className="timeline-sources">{manifestoLinks}</div>
                    </TimelineEntry>
                  );
                  const { entry, status, summary } = item;
                  return (
                    <TimelineEntry date={displayEvidenceDate(entry.date)} key={index} language={detail.language} status={status}
                      statusLabel={status && milestoneLabel(status)}>
                      {periodsByEvidence.get(entry)?.map(period => (
                        <div className="timeline-period" key={period.period} lang={pledge.language}>
                          <p>{inline(period.availability)}{period.coordination && <> {period.coordination}</>}</p>
                          {!entry.citations && <div className="timeline-sources"><a href={period.source}>{messages.periodSource}</a></div>}
                        </div>
                      ))}
                      <EvidenceContent {...entry} summary={periodsByEvidence.has(entry) ? '' : summary} />
                    </TimelineEntry>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </details>
    );
}

export function PledgeList({ records, parliamentaryTerms, messages, locale }: {
    records: PledgeRecord[];
    parliamentaryTerms: Partial<Record<string, ParliamentaryTerm>>;
    messages: Messages;
    locale: Locale;
}) {
    const [search, setSearch] = useState('');
    const [election, setElection] = useState('');
    const [party, setParty] = useState('');
    const [status, setStatus] = useState('');
    const [topic, setTopic] = useState('');
    const [openPledges, setOpenPledges] = useState<string[]>([]);
    const [scrollTarget, setScrollTarget] = useState('');
    const searchField = useRef<HTMLElement>(null);

    useEffect(() => {
      function restoreUrl() {
        const { search, hash } = window.location;
        const params = new URLSearchParams(search);
        const election = params.get('election') ?? '';
        const party = params.get('party') ?? '';
        const status = normalizePledgeStatus(params.get('status') ?? '');
        const topic = params.get('topic') ?? '';
        const id = hash.slice(1);
        const openId = records.some(({ pledge }) => pledge.id === id) ? id : '';
        const headingId = /^(ge\d+|topic-ge\d+-\d{2})$/.test(id) ? id : '';
        setSearch(params.get('q') ?? '');
        setElection(records.some(({ pledge }) => pledge.election === election) ? election : '');
        setParty(records.some(({ pledge }) => pledge.pledgedBy === party) ? party : '');
        setStatus(typeof status === 'string' && records.some(({ pledge }) => pledge.status === status) ? status : '');
        setTopic(records.some(({ pledge }) => pledge.cap.majorCode === topic || pledge.capSubtopic === topic) ? topic : '');
        setScrollTarget(openId || headingId);
        if (!headingId) setOpenPledges(openId ? [openId] : []);
      }

      restoreUrl();
      window.addEventListener('popstate', restoreUrl);
      window.addEventListener('hashchange', restoreUrl);
      return () => {
        window.removeEventListener('popstate', restoreUrl);
        window.removeEventListener('hashchange', restoreUrl);
      };
    }, [records]);

    useEffect(() => {
      if (!scrollTarget) return;
      const target = document.getElementById(scrollTarget);
      if (target && !target.closest('[hidden]')) target.scrollIntoView();
    }, [scrollTarget]);
    const terms = search.toLocaleLowerCase(locale).trim().split(/\s+/);
    const groups = new Map<Pledge['election'], { year: number; records: PledgeRecord[] }>();
    for (const record of records) {
      const group = groups.get(record.pledge.election);
      if (group) group.records.push(record);
      else groups.set(record.pledge.election, { year: record.pledge.year, records: [record] });
    }
    const elections = [...groups.entries()].sort(([, a], [, b]) => b.year - a.year);
    const multipleElections = elections.length > 1;
    const parties = [...new Map(records.map(({ pledge }) => [pledge.pledgedBy, pledge.pledgeMaker.name]))]
      .sort(([, a], [, b]) => a.localeCompare(b, locale));
    const multipleParties = parties.length > 1;
    const statusLabels = pledgeStatuses.map(status => [status, messages.statuses[status]] as const);
    const statuses = new Set(records.map(({ pledge }) => pledge.status));
    const topics = new Map<string, { label: string; subtopics: Map<string, string> }>();
    const topicCounts = new Map<string, number>();
    const matches = new Set<string>();
    for (const { pledge, title } of records) {
      const { majorCode, majorLabel, subtopicLabel } = pledge.cap;
      const subtopic = pledge.capSubtopic;
      const group = topics.get(majorCode) ?? { label: majorLabel, subtopics: new Map<string, string>() };
      group.subtopics.set(subtopic, subtopicLabel);
      topics.set(majorCode, group);
      const text = [pledge.title, title.text, pledge.election, pledge.year,
        pledge.pledgeMaker.name, pledge.pledgedBy, majorLabel, subtopicLabel].join(' ').toLocaleLowerCase(locale);
      if ((election && pledge.election !== election) || (status && pledge.status !== status)
        || (party && pledge.pledgedBy !== party)
        || !terms.every(term => text.includes(term))) continue;

      topicCounts.set(majorCode, (topicCounts.get(majorCode) ?? 0) + 1);
      topicCounts.set(subtopic, (topicCounts.get(subtopic) ?? 0) + 1);
      if (!topic || majorCode === topic || subtopic === topic) matches.add(pledge.id);
    }
    const sortedTopics = [...topics].sort(([, a], [, b]) => a.label.localeCompare(b.label, locale));
    const navigationElections = elections.flatMap(([code, group]) => {
      const id = code.toLowerCase();
      const matchingTopics = new Set(group.records.filter(({ pledge }) => matches.has(pledge.id))
        .map(({ pledge }) => pledge.cap.majorCode));
      if (matchingTopics.size === 0) return [];
      return [{
        id,
        label: `${code} · ${group.year}`,
        topics: sortedTopics.filter(([code]) => matchingTopics.has(code))
          .map(([code, { label }]) => ({ id: `topic-${id}-${code}`, label })),
      }];
    });
    const showNavigation = navigationElections.length > 1 || (navigationElections[0]?.topics.length ?? 0) > 1;
    const format = new Intl.NumberFormat(locale);
    const percent = new Intl.NumberFormat(locale, { style: 'percent' });
    const resultCount = messages.resultCount.replaceAll('{count}', format.format(matches.size))
      .replaceAll('{total}', format.format(records.length));

    function clearFilters() {
      setSearch('');
      setElection('');
      setParty('');
      setStatus('');
      setTopic('');
      writeTrackerUrl({ q: '', election: '', party: '', status: '', topic: '' });
      searchField.current?.focus();
    }

    function togglePledge(id: string) {
      const next = openPledges.includes(id) ? openPledges.filter(openId => openId !== id) : [...openPledges, id];
      setOpenPledges(next);
      writeTrackerUrl({}, next.at(-1) ?? '');
    }

    function renderRows(records: PledgeRecord[], grouped: boolean, showMaker: boolean) {
      return (
        <div className="pledge-group-list" hidden={!records.some(({ pledge }) => matches.has(pledge.id))}>
          {records.map(record => <PledgeRow key={record.pledge.id} record={record}
            open={openPledges.includes(record.pledge.id)} onToggle={() => togglePledge(record.pledge.id)}
            messages={messages} locale={locale} hidden={!matches.has(record.pledge.id)}
            grouped={grouped} showMaker={showMaker} />)}
        </div>
      );
    }

    return (
      <>
        <div className="filters">
          <label>
            {messages.search}
            <Input ref={searchField} type="search" placeholder={messages.searchPlaceholder}
              value={search} onValueChange={value => {
                setSearch(value);
                writeTrackerUrl({ q: value });
              }} />
          </label>
          {multipleElections && (
            <label>
              <span id="election-label">{messages.election}</span>
              <NativeSelect aria-labelledby="election-label" value={election} onChange={event => {
                setElection(event.target.value);
                writeTrackerUrl({ election: event.target.value });
              }}>
                <option value="">{messages.allElections}</option>
                {elections.map(([value]) => <option key={value}>{value}</option>)}
              </NativeSelect>
            </label>
          )}
          {multipleParties && (
            <label>
              <span id="party-label">{messages.party}</span>
              <NativeSelect aria-labelledby="party-label" value={party} onChange={event => {
                setParty(event.target.value);
                writeTrackerUrl({ party: event.target.value });
              }}>
                <option value="">{messages.allParties}</option>
                {parties.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </NativeSelect>
            </label>
          )}
          <label>
            <span id="topic-label">{messages.topic}</span>
            <NativeSelect aria-labelledby="topic-label" value={topic} onChange={event => {
              setTopic(event.target.value);
              writeTrackerUrl({ topic: event.target.value });
            }}>
              <option value="">{messages.allTopics}</option>
              {sortedTopics.map(([id, { label, subtopics }]) => (
                <optgroup key={id} label={label}>
                  <option value={id}>{messages.allInTopic.replace('{topic}', label)} ({format.format(topicCounts.get(id) ?? 0)})</option>
                  {[...subtopics].sort(([, a], [, b]) => a.localeCompare(b, locale)).map(([code, subtopic]) => (
                    <option key={code} value={code}>{subtopic} ({format.format(topicCounts.get(code) ?? 0)})</option>
                  ))}
                </optgroup>
              ))}
            </NativeSelect>
          </label>
          <label>
            <span id="status-label">{messages.status}</span>
            <NativeSelect aria-labelledby="status-label" value={status} onChange={event => {
              setStatus(event.target.value);
              writeTrackerUrl({ status: event.target.value });
            }}>
              <option value="">{messages.allStatuses}</option>
              {statusLabels.map(([value, label]) => statuses.has(value) &&
                <option key={value} value={value}>{label}</option>)}
            </NativeSelect>
          </label>
        </div>
        <div className="results-bar">
          <p id="count" aria-live="polite">{resultCount}</p>
          {(search || election || party || status || topic) && <Button variant="outline" onClick={clearFilters}>{messages.clearFilters}</Button>}
        </div>
        <div className="pledge-topic-layout">
          {showNavigation && <TopicNavigation elections={navigationElections} label={messages.topicNavigation} />}
          <section id="list" className="pledge-topics" aria-label={messages.resultsLabel}>
          {elections.map(([code, group]) => {
            const headingId = code.toLowerCase();
            const term = parliamentaryTerms[code];
            const byMaker = new Map<string, Pledge[]>();
            const byTopic = new Map<string, PledgeRecord[]>();
            for (const record of group.records) {
              const { pledgedBy } = record.pledge;
              const makerRecords = byMaker.get(pledgedBy);
              if (makerRecords) makerRecords.push(record.pledge);
              else byMaker.set(pledgedBy, [record.pledge]);
              const majorCode = record.pledge.cap.majorCode;
              const topicRecords = byTopic.get(majorCode);
              if (topicRecords) topicRecords.push(record);
              else byTopic.set(majorCode, [record]);
            }
            return (
              <section key={code} className="pledge-group" aria-labelledby={headingId}
                hidden={!group.records.some(record => matches.has(record.pledge.id))}>
                <div className="pledge-group-header">
                  <div>
                    <h2 id={headingId} tabIndex={-1}>{code} <span>· {group.year}</span></h2>
                    {term && <p className="parliamentary-term">{messages.parliamentaryTerm
                      .replace('{number}', format.format(term.number))
                      .replace('{start}', String(term.firstMeetingYear))
                      .replace('{end}', String(term.fullTermEndYear))}</p>}
                  </div>
                </div>
                {[...byMaker].filter(([maker]) => !party || maker === party).sort(([, a], [, b]) =>
                  (a[0].manifesto?.publishedOn ?? '').localeCompare(b[0].manifesto?.publishedOn ?? '')
                  || a[0].pledgeMaker.name.localeCompare(b[0].pledgeMaker.name, locale)
                ).map(([maker, pledges]) => {
                  const first = pledges[0];
                  const counts = new Map<string, number>();
                  for (const pledge of pledges) {
                    counts.set(pledge.status, (counts.get(pledge.status) ?? 0) + 1);
                  }
                  const breakdown = statusLabels.flatMap(([status, label]) => {
                    const count = counts.get(status);
                    return count ? [{ status, label, count }] : [];
                  });
                  return (
                    <div key={maker} className="manifesto-summary" role="group" aria-labelledby={`${headingId}-${maker}-manifesto`}>
                      <p id={`${headingId}-${maker}-manifesto`} className="manifesto-summary-title">
                        {messages.manifestoSummary.replace('{maker}', first.pledgeMaker.name)
                          .replace('{count}', format.format(pledges.length))}
                      </p>
                      <div className="status-bar" aria-hidden="true">
                        {breakdown.map(({ status, count }) => (
                          <span key={status} data-status={status} style={{ flexGrow: count }} />
                        ))}
                      </div>
                      <ul className="stats" role="list" aria-label={messages.statusSummary}>
                        {breakdown.map(({ status, label, count }) => (
                          <li key={status} data-status={status}>
                            <strong>{format.format(count)}</strong> {label}
                            <span className="status-share"> · {percent.format(count / pledges.length)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                {sortedTopics.map(([id, { label }]) => {
                  const topicRecords = byTopic.get(id);
                  if (!topicRecords) return null;
                  const topicHeadingId = `topic-${headingId}-${id}`;
                  const { subtopics, ungrouped } = groupTopicRecords(topicRecords, locale);
                  return (
                    <section key={id} className="pledge-topic" aria-labelledby={topicHeadingId}
                      hidden={!topicRecords.some(({ pledge }) => matches.has(pledge.id))}>
                      <h3 id={topicHeadingId} tabIndex={-1}>{label}</h3>
                      {ungrouped.length > 0 && renderRows(ungrouped, false, byMaker.size > 1)}
                      {subtopics.map(([subtopicCode, group]) => (
                        <div key={subtopicCode} className="pledge-subtopic"
                          hidden={!group.records.some(({ pledge }) => matches.has(pledge.id))}>
                          <h4>{group.label}</h4>
                          {renderRows(group.records, true, byMaker.size > 1)}
                        </div>
                      ))}
                    </section>
                  );
                })}
              </section>
            );
          })}
          {matches.size === 0 && <p className="empty">{messages.empty}</p>}
        </section>
      </div>
    </>
  );
}
