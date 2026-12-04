import type { MetadataRoute } from 'next';
import { enabledLocales, localePath, updateHistoryPath } from './i18n/messages';
import { publicUrl } from './seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [...enabledLocales.flatMap(locale => [localePath(locale), updateHistoryPath(locale)]), '/methodology/'].flatMap(path => {
    const url = publicUrl(path);
    return url ? [{ url }] : [];
  });
}
