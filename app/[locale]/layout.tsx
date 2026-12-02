import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { Document } from '../document';
import { defaultLocale, enabledLocales, isEnabledLocale } from '../i18n/messages';
import { trackerMetadata } from '../seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return enabledLocales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps) {
  const { locale } = await params;
  if (!isEnabledLocale(locale)) notFound();
  return trackerMetadata(locale, locale === defaultLocale);
}

type LayoutProps = { params: Promise<{ locale: string }> };

export default async function Layout({ children, params }: LayoutProps & { children: ReactNode }) {
  const { locale } = await params;
  if (!isEnabledLocale(locale)) notFound();
  return <Document locale={locale}>{children}</Document>;
}
