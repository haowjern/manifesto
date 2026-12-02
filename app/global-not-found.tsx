import type { Metadata } from 'next';
import Link from 'next/link';
import { Document } from './document';
import { defaultLocale, localeConfig, localePath } from './i18n/messages';

const { messages } = localeConfig(defaultLocale);

export const metadata: Metadata = {
  title: `${messages.missingPage} | ${messages.title}`,
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  return (
    <Document locale={defaultLocale}>
      <main className="wrap">
        <h1>{messages.missingPage}</h1>
        <p>{messages.missingPageDescription}</p>
        <Link className="return-link" href={localePath(defaultLocale)}>
          {messages.backToTracker}
        </Link>
      </main>
    </Document>
  );
}
