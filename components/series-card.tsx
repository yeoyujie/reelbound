import Image from "next/image";
import Link from "next/link";
import type { Series } from "@/data/series";
import { getEntryEpisode } from "@/lib/episodes";
import { firstSentence, localizedText, tagList, type Dictionary, type Locale } from "@/lib/i18n";
import { seriesFacts, type SeriesBadge } from "@/lib/series-facts";

type SeriesCardProps = {
  series: Series;
  badge?: SeriesBadge;
  locale: Locale;
  dictionary: Dictionary;
};

export function SeriesCard({ series, badge, locale, dictionary }: SeriesCardProps) {
  const firstEpisode = getEntryEpisode(series);
  const title = localizedText(series.title, locale);
  const description = localizedText(series.description, locale);
  const tags = tagList(series.tags, locale);
  const facts = seriesFacts(series, locale);
  const badgeLabel =
    badge &&
    {
      "new-episode": dictionary.badgeNewEpisode,
      complete: dictionary.badgeComplete,
      "season-complete": dictionary.badgeSeasonComplete.replace(
        "{season}",
        String(series.completeSeason),
      ),
    }[badge];

  if (!firstEpisode) return null;

  return (
    <Link
      className="series-card"
      href={`/${locale}/series/${series.slug}/episode/${firstEpisode.slug}`}
      aria-label={`${dictionary.watchSeries}: ${[title, badgeLabel, facts].filter(Boolean).join(", ")}`}
    >
      <div className="series-card-surface">
        <div className="series-artwork" aria-hidden="true">
          <div className="series-artwork-frame">
            {series.thumbnail ? (
              <Image
                src={series.thumbnail}
                alt=""
                fill
                sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 460px"
              />
            ) : (
              <div className="series-artwork-fallback">
                <span className="artwork-kicker">{dictionary.seriesLabel}</span>
                <span className="artwork-title">{title}</span>
                <span className="artwork-count">{facts}</span>
              </div>
            )}
            {badgeLabel && (
              <span className="series-card-badge" data-badge={badge}>
                {badgeLabel}
              </span>
            )}
          </div>
          <div className="series-card-details">
            {series.thumbnail && (
              <Image
                className="series-card-details-tint"
                src={series.thumbnail}
                alt=""
                fill
                sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 460px"
              />
            )}
            <span className="series-card-play">
              <span className="series-card-play-icon">
                <svg viewBox="0 0 16 16">
                  <path d="M5 3.5v9l7.5-4.5z" />
                </svg>
              </span>
              {dictionary.watchSeries}
            </span>
            <strong className="series-card-details-title">{title}</strong>
            <span className="series-card-facts">{facts}</span>
            {tags.length > 0 && <span className="series-card-tags">{tags.join(" · ")}</span>}
            <span className="series-card-synopsis">{description}</span>
          </div>
        </div>
        <div className="series-card-copy">
          <h3>{title}</h3>
          <p className="series-card-facts">{facts}</p>
          {tags.length > 0 && <p className="series-card-tags">{tags.join(" · ")}</p>}
          <p className="series-card-hook">{firstSentence(description)}</p>
        </div>
      </div>
    </Link>
  );
}
