import type { MetadataRoute } from 'next';
import { enabledLocales, localePath } from './i18n/messages';
import { publicUrl } from './seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [...enabledLocales.map(localePath), '/methodology/'].flatMap(path => {
    const url = publicUrl(path);
    return url ? [{ url }] : [];
  });
}
