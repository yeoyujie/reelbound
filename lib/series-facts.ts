import type { Series } from "@/data/series";
import type { Locale } from "@/lib/i18n";

/**
 * Episodes a viewer would count: split parts count once, and specials and
 * compilations don't count. A series with neither falls back to its videos.
 */
export function countEpisodes(series: Series) {
  const count = series.episodes.filter(
    (episode) =>
      episode.kind !== "compilation" && episode.kind !== "special" && (episode.part ?? 1) === 1,
  ).length;

  return count || series.episodes.length;
}

/** What a series holds, e.g. "2 seasons · 26 episodes". One season goes unsaid. */
export function seriesFacts(series: Series, locale: Locale) {
  const seasons = new Set(series.episodes.map((episode) => episode.season ?? 1)).size;
  const episodes = countEpisodes(series);
  const facts =
    locale === "zh-CN"
      ? [seasons > 1 && `${seasons}\u00a0季`, `${episodes}\u00a0集`]
      : [
          seasons > 1 && `${seasons}\u00a0seasons`,
          `${episodes}\u00a0${episodes === 1 ? "episode" : "episodes"}`,
        ];

  return facts.filter(Boolean).join(" · ");
}
