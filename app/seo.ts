import type { Metadata } from 'next';
import { defaultLocale, enabledLocales, localeConfig, localePath, type Locale } from './i18n/messages';
import { socialCard } from './social-card';

const configuredOrigin = process.env.SITE_ORIGIN?.trim();
const basePath = process.env.PAGES_BASE_PATH ?? '';
const origin = configuredOrigin ? new URL(configuredOrigin) : undefined;

if (origin && (origin.protocol !== 'https:' || origin.href !== origin.origin + '/')) {
  throw new Error('SITE_ORIGIN must be an HTTPS origin without a path, query, or fragment.');
}

export function publicUrl(path: string): string | undefined {
  return origin ? new URL(basePath + path, origin).href : undefined;
}

export function trackerMetadata(locale: Locale, englishAlias = false, page?: {
  path: string; title: string; description: string;
}): Metadata {
  const { title, description } = page ?? localeConfig(locale).messages;
  const url = publicUrl(page?.path ?? localePath(locale));
  const imageUrl = publicUrl(socialCard.path);
  const imageAlt = localeConfig(defaultLocale).messages.title;
  const languages: Record<string, string> = {};
  if (url && !page) {
    for (const language of enabledLocales) {
      languages[language] = publicUrl(localePath(language))!;
    }
    languages['x-default'] = languages[defaultLocale];
  }

  return {
    title,
    description,
    alternates: url ? { canonical: url, languages: Object.keys(languages).length > 2 ? languages : undefined } : undefined,
    robots: englishAlias ? { index: false, follow: true } : undefined,
    openGraph: {
      type: 'website',
      siteName: localeConfig(defaultLocale).messages.title,
      title,
      description,
      url,
      images: imageUrl ? [{ url: imageUrl, width: socialCard.width, height: socialCard.height, alt: imageAlt }] : undefined,
    },
    twitter: {
      card: imageUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      images: imageUrl ? [{ url: imageUrl, alt: imageAlt }] : undefined,
    },
  };
}
