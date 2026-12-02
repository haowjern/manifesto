'use client';

import { useRouter } from 'next/navigation';
import { localeNames, localePath, type Locale } from '../i18n/messages';
import { NativeSelect } from './native-select';

export function LanguageSelector({ locale, locales, label }: {
  locale: Locale; locales: readonly Locale[]; label: string;
}) {
  const router = useRouter();

  return (
    <label className="language-selector">
      <span id="language-label">{label}</span>
      <NativeSelect aria-labelledby="language-label" value={locale} onChange={event => {
        const selected = locales.find(language => language === event.target.value);
        if (selected) router.push(localePath(selected));
      }}>
        {locales.map(language => <option key={language} value={language} lang={language}>{localeNames[language]}</option>)}
      </NativeSelect>
    </label>
  );
}
