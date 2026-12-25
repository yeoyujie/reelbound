import { ContinueWatchingRow } from "@/components/continue-watching-row";
import { seriesCatalog } from "@/data/series";
import { resolveEpisodes } from "@/lib/episodes";
import { getDictionary, localizedText, type Locale } from "@/lib/i18n";

/** Links back to the last opened episode of each series; empty for new visitors. */
export function ContinueWatching({ locale }: { locale: Locale }) {
  const dictionary = getDictionary(locale);

  return (
    <ContinueWatchingRow
      locale={locale}
      catalogue={seriesCatalog.map((series) => ({
        slug: series.slug,
        title: localizedText(series.title, locale),
        thumbnail: series.thumbnail,
        episodes: resolveEpisodes(series).map((item) => item.slug),
      }))}
      dictionary={{
        heading: dictionary.continueWatching,
        note: dictionary.continueNote,
        clear: dictionary.continueClear,
        clearLabel: dictionary.continueClearLabel,
        cleared: dictionary.continueCleared,
      }}
    />
  );
}
