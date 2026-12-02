import type { Pledge, PledgeStatus } from '../pledges';

export const defaultLocale = 'en';
export const localeNames = {
  en: 'English',
  ms: 'Bahasa Melayu',
  'zh-Hans': '简体中文',
  ta: 'தமிழ்',
} as const;

export type Locale = keyof typeof localeNames;

const english = {
  title: 'OpenManifesto',
  description: 'Campaign promises from Malaysia’s federal elections, with sources and evidence of delivery.',
  coverageLabel: 'Tracker coverage',
  indexed: 'indexed',
  assessed: 'assessed',
  awaitingReview: 'awaiting review',
  search: 'Search pledges',
  searchPlaceholder: 'Search by keyword',
  election: 'Election',
  allElections: 'All elections',
  status: 'Status',
  allStatuses: 'All statuses',
  clearFilters: 'Clear filters',
  resultsLabel: 'Pledge results',
  resultCount: '{count} of {total} pledges',
  empty: 'No pledges match your search and filters.',
  missingPage: 'Page not found',
  missingPageDescription: 'This page may have moved, or the link may be incorrect.',
  backToTracker: 'Back to the pledge tracker',
  author: 'Promised by {party}',
  responsible: 'Responsible for delivery',
  deadline: 'Deadline',
  deliveryTest: 'Delivery test',
  assessment: 'Assessment',
  assessmentAtDeadline: 'At the deadline',
  evidence: 'Evidence timeline',
  pending: 'Evidence review is pending.',
  language: 'Language',
  scope: 'Coverage is based on published federal election manifestos.',
  footerLinks: 'Tracker information and contributions',
  methodology: 'How we rate pledges',
  githubRepository: 'View on GitHub',
  submitEvidence: 'Submit evidence',
  statuses: {
    Met: 'Met',
    'Partly met': 'Partly met',
    'In progress': 'In progress',
    'Not met': 'Not met',
    'Not met by the deadline': 'Not met by the deadline',
    'Insufficient evidence': 'Insufficient evidence',
    'Awaiting review': 'Awaiting review',
  } satisfies Record<PledgeStatus, string>,
};

export type Messages = typeof english;
export type PledgeTranslation = Partial<Pick<Pledge, 'title' | 'detail'>>;
type LocaleConfig = {
  messages: Messages;
  pledges?: Readonly<Record<string, PledgeTranslation>>;
};

const dictionaries: Partial<Record<Locale, LocaleConfig>> = {
  en: { messages: english },
};

export const enabledLocales = (Object.keys(localeNames) as Locale[]).filter(locale => dictionaries[locale]);

export function isEnabledLocale(value: string): value is Locale {
  return enabledLocales.some(locale => locale === value);
}

export function localeConfig(locale: Locale): LocaleConfig {
  const config = dictionaries[locale];
  if (!config) throw new Error(`Locale is not enabled: ${locale}`);
  return config;
}

export function localizedPledgeText(
  pledge: Pick<Pledge, 'id' | 'title' | 'detail' | 'language'>,
  locale: Locale,
  field: keyof PledgeTranslation,
) {
  const translation = localeConfig(locale).pledges?.[pledge.id]?.[field];
  if (translation?.trim()) return { text: translation, language: locale };

  if (pledge.language !== locale) {
    const english = dictionaries[defaultLocale]?.pledges?.[pledge.id]?.[field];
    if (english?.trim()) return { text: english, language: defaultLocale };
  }

  return { text: pledge[field], language: pledge.language };
}

export function localePath(locale: Locale) {
  return locale === defaultLocale ? '/' : `/${locale}/`;
}
