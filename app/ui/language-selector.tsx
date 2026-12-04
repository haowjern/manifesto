'use client';

import { useRouter } from 'next/navigation';
import { localeNames, localePath, updateHistoryPath, type Locale } from '../i18n/messages';
import { NativeSelect } from './native-select';

export function LanguageSelector({ locale, locales, label, inUpdateHistory = false }: {
  locale: Locale; locales: readonly Locale[]; label: string; inUpdateHistory?: boolean;
}) {
  const router = useRouter();

  if (locales.length === 1) {
    return <span className="language-label" lang={locale}>{localeNames[locale]}</span>;
  }

  return (
    <div className="language-selector">
      <NativeSelect aria-label={label} value={locale} onChange={event => {
        const selected = locales.find(language => language === event.target.value);
        if (selected) router.push(inUpdateHistory ? updateHistoryPath(selected) : localePath(selected));
      }}>
        {locales.map(language => <option key={language} value={language} lang={language}>{localeNames[language]}</option>)}
      </NativeSelect>
    </div>
  );
}
