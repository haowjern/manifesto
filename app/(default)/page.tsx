import { defaultLocale } from '../i18n/messages';
import { Tracker } from '../tracker';

export default function Home() {
  return <Tracker locale={defaultLocale} />;
}
