import { notFound } from 'next/navigation';
import { isEnabledLocale } from '../i18n/messages';
import { Tracker } from '../tracker';

export default async function LocalizedHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isEnabledLocale(locale)) notFound();
  return <Tracker locale={locale} />;
}
