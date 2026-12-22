import type { Series } from "@/data/series";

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
