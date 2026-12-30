import { ArchiveMissing } from '@/components/gallery/ArchiveMissing';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';

/** 404 view for hidden or unknown archive codes (deleted codes return 410 from middleware.ts). */
export default function ArchiveNotFound() {
  const locale = getServerLocale();
  const t = getDict(locale);
  return <ArchiveMissing locale={locale} t={t} />;
}
