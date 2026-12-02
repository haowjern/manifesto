'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { Pledge } from './pledges';
import { defaultLocale, type Locale, type Messages, type localizedPledgeText } from './i18n/messages';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { NativeSelect } from './ui/native-select';
import { Badge } from './ui/badge';

type LocalizedText = ReturnType<typeof localizedPledgeText>;
type PledgeRecord = { pledge: Pledge; title: LocalizedText; detail: LocalizedText };

function inline(text: string): ReactNode[] {
  const tokens = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/[^)]+)\)/g;
  const parts: ReactNode[] = [];
  let position = 0;
  for (const match of text.matchAll(tokens)) {
    const { index } = match;
    parts.push(text.slice(position, index));
    parts.push(match[1]
      ? <strong key={index}>{match[1]}</strong>
      : <a key={index} href={match[3]}>{match[2]}</a>);
    position = index + match[0].length;
  }
  parts.push(text.slice(position));
  return parts;
}

function PledgeRow({ record, hidden, messages, locale }: {
  record: PledgeRecord; hidden: boolean; messages: Messages; locale: Locale;
}) {
  const { pledge, title, detail } = record;
  const lines = detail.text.split('\n').map(line => line.trim()).filter(Boolean);
  const notes = lines.filter(line => !line.startsWith('- '));
  const timeline = lines.filter(line => line.startsWith('- '));
  const sourceLanguage = pledge.sources.find(item => item.language === locale)?.language
    ?? pledge.sources.find(item => item.language === defaultLocale)?.language
    ?? pledge.sources[0].language;
  const sources = pledge.sources.filter(source => source.language === sourceLanguage);
  const assessment = pledge.assessment;
  const assessmentDate = assessment?.asOf && new Intl.DateTimeFormat(locale, {
    dateStyle: 'long', timeZone: 'UTC',
  }).format(new Date(assessment.asOf));

  return (
    <details id={pledge.id} hidden={hidden}>
      <summary>
        <span className="title" lang={title.language}>{title.text}</span>
        <Badge status={pledge.status}>{messages.statuses[pledge.status]}</Badge>
      </summary>
      <div className="detail">
        <p>{messages.author.replace('{party}', pledge.pledgeMaker.name)}</p>
        {sources.map(source => (
          <p key={source.url}>
            <a lang={defaultLocale} hrefLang={source.language} href={source.url}>{source.label}</a>
          </p>
        ))}
        {pledge.deadline && <p><strong>{messages.deadline}:</strong> <span lang={pledge.language}>{pledge.deadline}</span></p>}
        {pledge.responsible && <p><strong>{messages.responsible}:</strong> <span lang={pledge.language}>{pledge.responsible}</span></p>}
        {pledge.deliveryTest && <p><strong>{messages.deliveryTest}:</strong> <span lang={pledge.language}>{pledge.deliveryTest}</span></p>}
        {assessment && (
          <p>
            <strong>{messages.assessment}:</strong> {messages.statuses[assessment.status]}
            {assessmentDate ? ` · ${assessmentDate}` : ` · ${messages.assessmentAtDeadline}`}
            {' · '}<span lang={pledge.language}>{assessment.rationale}</span>
          </p>
        )}
        {notes.map((line, index) => <p key={index} lang={detail.language}>{inline(line)}</p>)}
        {timeline.length > 0 && (
          <>
            <h3>{messages.evidence}</h3>
            <ul lang={detail.language}>{timeline.map((line, index) => <li key={index}>{inline(line.slice(2))}</li>)}</ul>
          </>
        )}
        {pledge.status === 'Awaiting review' && <p>{messages.pending}</p>}
      </div>
    </details>
  );
}

export function PledgeList({ records, messages, locale }: {
  records: PledgeRecord[]; messages: Messages; locale: Locale;
}) {
  const [search, setSearch] = useState('');
  const [election, setElection] = useState('');
  const [status, setStatus] = useState('');
  const searchField = useRef<HTMLElement>(null);
  const terms = search.toLocaleLowerCase(locale).trim().split(/\s+/);
  const groups = new Map<Pledge['election'], { year: number; records: PledgeRecord[] }>();
  for (const record of records) {
    const group = groups.get(record.pledge.election);
    if (group) group.records.push(record);
    else groups.set(record.pledge.election, { year: record.pledge.year, records: [record] });
  }
  const elections = [...groups.entries()].sort(([, a], [, b]) => b.year - a.year);
  const multipleElections = elections.length > 1;
  const statuses = [...new Set(records.map(({ pledge }) => pledge.status))];
  const matches = new Set(records.filter(({ pledge, title }) => {
    const text = [pledge.title, title.text, pledge.election, pledge.year,
      pledge.pledgeMaker.name, pledge.pledgedBy, pledge.topicName].join(' ').toLocaleLowerCase(locale);
    return terms.every(term => text.includes(term))
      && (!election || pledge.election === election)
      && (!status || pledge.status === status);
  }).map(({ pledge }) => pledge.id));
  const format = new Intl.NumberFormat(locale);
  const resultCount = messages.resultCount.replaceAll('{count}', format.format(matches.size))
    .replaceAll('{total}', format.format(records.length));

  function clearFilters() {
    setSearch('');
    setElection('');
    setStatus('');
    searchField.current?.focus();
  }

  return (
    <>
      <div className={multipleElections ? 'filters' : 'filters filters-single-election'}>
        <label>
          {messages.search}
          <Input ref={searchField} type="search" placeholder={messages.searchPlaceholder}
            value={search} onValueChange={setSearch} />
        </label>
        {multipleElections && (
          <label>
            <span id="election-label">{messages.election}</span>
            <NativeSelect aria-labelledby="election-label" value={election} onChange={event => setElection(event.target.value)}>
              <option value="">{messages.allElections}</option>
              {elections.map(([value]) => <option key={value}>{value}</option>)}
            </NativeSelect>
          </label>
        )}
        <label>
          <span id="status-label">{messages.status}</span>
          <NativeSelect aria-labelledby="status-label" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">{messages.allStatuses}</option>
            {statuses.map(value => <option key={value} value={value}>{messages.statuses[value]}</option>)}
          </NativeSelect>
        </label>
      </div>
      <div className="results-bar">
        <p id="count" aria-live="polite">{resultCount}</p>
        {(search || election || status) && <Button variant="outline" onClick={clearFilters}>{messages.clearFilters}</Button>}
      </div>
      <section id="list" aria-label={messages.resultsLabel}>
        {elections.map(([code, group]) => {
          const headingId = code.toLowerCase();
          const indexed = group.records.length;
          const assessed = group.records.filter(({ pledge }) => pledge.status !== 'Awaiting review').length;
          return (
            <section key={code} className="pledge-group" aria-labelledby={headingId}
              hidden={!group.records.some(record => matches.has(record.pledge.id))}>
              <div className="pledge-group-header">
                <h2 id={headingId}>{code} <span>· {group.year}</span></h2>
                <ul className="stats" aria-label={messages.coverageLabel}>
                  <li><strong>{format.format(indexed)}</strong> {messages.indexed}</li>
                  <li><strong>{format.format(assessed)}</strong> {messages.assessed}</li>
                  <li><strong>{format.format(indexed - assessed)}</strong> {messages.awaitingReview}</li>
                </ul>
              </div>
              <div className="pledge-group-list">
                {group.records.map(record => <PledgeRow key={record.pledge.id} record={record}
                  messages={messages} locale={locale} hidden={!matches.has(record.pledge.id)} />)}
              </div>
            </section>
          );
        })}
        {matches.size === 0 && <p className="empty">{messages.empty}</p>}
      </section>
    </>
  );
}
