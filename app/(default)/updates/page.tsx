import { defaultLocale } from '../../i18n/messages';
import { UpdateHistory, updateHistoryMetadata } from '../../update-history';

export const metadata = updateHistoryMetadata(defaultLocale);

export default function UpdatesPage() {
  return <UpdateHistory locale={defaultLocale} />;
}
