import type { ReactNode } from 'react';
import { Document } from '../document';
import { defaultLocale } from '../i18n/messages';
import { trackerMetadata } from '../seo';

export const metadata = trackerMetadata(defaultLocale);

export default function Layout({ children }: { children: ReactNode }) {
  return <Document locale={defaultLocale}>{children}</Document>;
}
