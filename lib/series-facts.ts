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

export type SeriesBadge = "new-episode" | "complete" | "season-complete";

const NEW_EPISODE_MS = 7 * 24 * 60 * 60 * 1000;

/** Douyin video IDs open with their upload time: Unix seconds in the top 32 bits. */
function uploadedAt(videoId: string) {
  return Number(BigInt(videoId) >> BigInt(32)) * 1000;
}

/**
 * The one badge a poster may carry. A new episode wins because it expires;
 * compilations never count as new, since they only re-cut earlier episodes.
 */
export function seriesBadge(series: Series, now: number): SeriesBadge | undefined {
  const hasNewEpisode = series.episodes.some(
    (episode) =>
      episode.kind !== "compilation" && now - uploadedAt(episode.videoId) < NEW_EPISODE_MS,
  );

  if (hasNewEpisode) return "new-episode";
  if (series.complete) return "complete";

  const latestSeason = Math.max(...series.episodes.map((episode) => episode.season ?? 1));
  return series.completeSeason === latestSeason ? "season-complete" : undefined;
}
