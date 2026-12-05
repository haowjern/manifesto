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
  description: 'What did parties promise at Malaysia’s federal elections? Track which pledges have been delivered and see the evidence.',
  statusSummary: 'Pledges by status',
  manifestoSummary: '{maker} · {count} manifesto pledges',
  coalitionContext: 'Coalition context',
  updateHistory: 'Update history',
  updateHistoryDescription: 'See when OpenManifesto added, edited or removed pledge records.',
  noUpdates: 'No updates have been published yet.',
  ratingChange: 'Rating changed from {from} to {to}',
  newEvidence: 'New evidence',
  updateKinds: {
    added: 'Pledge added',
    edited: 'Pledge updated',
    removed: 'Pledge removed',
  },
  parliamentaryTerm: 'Parliament {number} · {start}–{end} if it serves a full term',
  search: 'Search pledges',
  searchPlaceholder: 'Search by keyword',
  election: 'Election',
  allElections: 'All elections',
  party: 'Party or coalition',
  allParties: 'All parties and coalitions',
  status: 'Status',
  allStatuses: 'All statuses',
  topic: 'Topic',
  allInTopic: 'All {topic}',
  allTopics: 'All topics',
  topicNavigation: 'Contents',
  clearFilters: 'Clear filters',
  resultsLabel: 'Pledge results',
  resultCount: 'Showing {count} of {total} pledges',
  empty: 'No pledges match your search and filters.',
  missingPage: 'Page not found',
  missingPageDescription: 'This page may have moved, or the link may be incorrect.',
  backToTracker: 'Back to the pledge tracker',
  author: 'Pledged by',
  manifestoReason: 'Why they pledged it',
  responsible: 'Who can act',
  deliveryTest: 'What counts as delivery',
  reviewProcess: 'How we review',
  periodSource: 'Source',
  timeline: 'Timeline',
  timelineAssessment: 'Tracker assessment',
  pledgedInManifesto: 'Pledged in the manifesto',
  governmentTookOffice: '{government} took office',
  governmentStartSource: 'Source for the date',
  language: 'Language',
  scope: 'Coverage is based on published federal election manifestos.',
  footerLinks: 'Tracker information and contributions',
  methodology: 'How we rate pledges',
  githubRepository: 'View on GitHub',
  submitEvidence: 'Submit evidence',
  statuses: {
    Fulfilled: 'Fulfilled',
    'In progress': 'In progress',
    'Not started': 'Not started',
    'Partially fulfilled': 'Partially fulfilled',
    Unfulfilled: 'Unfulfilled',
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

export function updateHistoryPath(locale: Locale) {
  return `${localePath(locale)}updates/`;
}
