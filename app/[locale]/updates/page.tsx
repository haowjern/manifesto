import { notFound } from 'next/navigation';
import { defaultLocale, isEnabledLocale } from '../../i18n/messages';
import { UpdateHistory, updateHistoryMetadata } from '../../update-history';

type UpdatesPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: UpdatesPageProps) {
  const { locale } = await params;
  if (!isEnabledLocale(locale)) notFound();
  return updateHistoryMetadata(locale, locale === defaultLocale);
}

export default async function LocalizedUpdatesPage({ params }: UpdatesPageProps) {
  const { locale } = await params;
  if (!isEnabledLocale(locale)) notFound();
  return <UpdateHistory locale={locale} />;
}
