import type { ReactNode } from 'react';
import type { Locale } from './i18n/messages';
import './globals.css';

export function Document({ children, locale }: { children: ReactNode; locale: Locale }) {
  return <html lang={locale}><body>{children}</body></html>;
}
