import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  seriesCatalog,
  type Episode,
  type EpisodeVideoSource,
} from "@/data/series";
import { EpisodeNavigation } from "@/components/episode-navigation";
import { EpisodeShare } from "@/components/episode-share";
import { EpisodePlayerSourceSync } from "@/components/episode-player-provider";
import { WatchProgressRecorder } from "@/components/watch-progress-recorder";
import {
  episodeLabel,
  episodeRouteParams,
  episodeTitle,
  findEpisode,
  getAdjacentEpisodes,
  recapNote,
  type ResolvedEpisode,
} from "@/lib/episodes";
import {
  getDictionary,
  isLocale,
  localeAlternates,
  localizedText,
  type Locale,
} from "@/lib/i18n";
import type { Metadata } from "next";

export function generateStaticParams() {
  return episodeRouteParams(seriesCatalog);
}

type EpisodeRouteProps = PageProps<"/[lang]/series/[slug]/episode/[episode]">;

export async function generateMetadata({
  params,
}: EpisodeRouteProps): Promise<Metadata> {
  const { lang, slug, episode: episodeParam } = await params;
  if (!isLocale(lang)) notFound();

  const series = seriesCatalog.find((item) => item.slug === slug);
  const current = series && findEpisode(series, episodeParam);

  if (!series || !current) notFound();
  const { episode } = current;

  const seriesTitle = localizedText(series.title, lang);
  const name = episodeTitle(series, current, lang);
  const title = episodePageTitle(seriesTitle, name, lang);
  const description = localizedText(episode.description ?? series.description, lang);

  return {
    title: { absolute: title },
    description,
    alternates: localeAlternates(lang, `/series/${series.slug}/episode/${current.slug}`),
    openGraph: {
      title,
      description,
      type: "video.episode",
    },
    twitter: { card: "summary_large_image" },
  };
}

function episodePageTitle(seriesTitle: string, episodeName: string, locale: Locale) {
  return locale === "zh-CN"
    ? `${seriesTitle} · ${episodeName}｜Reelbound`
    : `${seriesTitle} — ${episodeName} | Reelbound`;
}

// Switching episodes intentionally waits for the next episode so the current
// one stays on screen (see the Suspense boundary in the episode layout) rather
// than flashing a fallback. In production, episode pages are fully static and
// episode links prefetch them, so the wait is effectively instant.
export const instant = false;

export default async function EpisodePage({ params }: EpisodeRouteProps) {
  const { lang, slug, episode: episodeParam } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const dictionary = getDictionary(locale);
  const series = seriesCatalog.find((item) => item.slug === slug);
  const current = series && findEpisode(series, episodeParam);

  if (!series || !current) notFound();
  const { episode } = current;

  const { previous: previousEpisode, next: nextEpisode } = getAdjacentEpisodes(
    series,
    current,
  );
  const seriesTitle = localizedText(series.title, locale);
  const title = episodeTitle(series, current, locale);
  const recap = recapNote(current, locale);
  const videoSource = await addDouyinDimensions(episode);
  const navTarget = (item: ResolvedEpisode) => ({
    href: `/${locale}/series/${series.slug}/episode/${item.slug}`,
    label: episodeLabel(series, item, locale),
    title: item.episode.title && localizedText(item.episode.title, locale),
  });

  return (
    <>
      <EpisodePlayerSourceSync
        source={videoSource}
        title={`${seriesTitle} — ${title}`}
      />
      <WatchProgressRecorder
        series={series.slug}
        episode={current.slug}
        label={{
          en: episodeLabel(series, current, "en"),
          zh: episodeLabel(series, current, "zh-CN"),
        }}
      />
      <div className="episode-details">
        <div className="episode-heading">
          <p className="episode-kicker">
            {episode.title
              ? `${seriesTitle} · ${episodeLabel(series, current, locale)}`
              : seriesTitle}
          </p>
          <h1 id="episode-title">{title}</h1>
        </div>
        <EpisodeShare
          text={episodePageTitle(seriesTitle, title, locale)}
          dictionary={{
            share: dictionary.share,
            shareEpisode: dictionary.shareEpisode,
            copyLink: dictionary.copyLink,
            linkCopied: dictionary.linkCopied,
          }}
        />
        {recap && <p className="episode-recap">{recap}</p>}
        <p className="episode-description">
          {localizedText(episode.description ?? series.description, locale)}
        </p>
        <Link
          className="episode-report"
          href={`/${locale}/feedback?type=bug&series=${series.slug}&episode=${current.slug}`}
          prefetch={false}
        >
          {dictionary.reportProblem}
        </Link>
      </div>

      <EpisodeNavigation
        ariaLabel={dictionary.episode}
        previous={
          previousEpisode && {
            ...navTarget(previousEpisode),
            direction: dictionary.previousEpisode,
          }
        }
        next={
          nextEpisode && {
            ...navTarget(nextEpisode),
            direction: dictionary.nextEpisode,
          }
        }
      />
    </>
  );
}

async function addDouyinDimensions(
  source: Pick<Episode, "videoId" | "videoWidth" | "videoHeight">,
): Promise<EpisodeVideoSource> {
  // Cached so the whole episode page prerenders and episode links can prefetch
  // it complete, rather than flashing the Suspense fallback on navigation.
  "use cache";
  cacheLife("days");

  try {
    const endpoint = new URL(
      "https://open.douyin.com/api/douyin/v1/video/get_iframe_by_video",
    );
    endpoint.searchParams.set("video_id", source.videoId);

    const response = await fetch(endpoint);
    if (!response.ok) return source;

    const result: {
      err_no?: number;
      data?: { video_width?: number; video_height?: number };
    } = await response.json();

    if (result.err_no !== 0) return source;

    return {
      ...source,
      videoWidth: result.data?.video_width ?? source.videoWidth,
      videoHeight: result.data?.video_height ?? source.videoHeight,
    };
  } catch {
    return source;
  }
}
