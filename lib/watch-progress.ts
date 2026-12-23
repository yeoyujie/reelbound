import type { LocalizedText } from "@/data/series";
import type { Locale } from "@/lib/i18n";

/**
 * Which episode of each series was last opened, kept in this browser only.
 * It says nothing about how far an episode was watched: Douyin's player
 * doesn't report playback.
 */
export type OpenedEpisode = {
  series: string;
  episode: string;
  /** Saved in both languages, so the homepage needn't download every label. */
  label: LocalizedText;
};

/** What the homepage needs to know about a series to link back into it. */
export type ContinueSeries = {
  slug: string;
  title: string;
  thumbnail?: string;
  /** Every current episode slug; saved episodes missing here are left out. */
  episodes: string[];
};

export type ContinueItem = {
  slug: string;
  title: string;
  thumbnail?: string;
  label: string;
  href: string;
};

export const watchProgressKey = "reelbound-watch-progress";

const version = 1;
const maxStored = 12;
const maxShown = 4;

function isOpenedEpisode(value: unknown): value is OpenedEpisode {
  if (typeof value !== "object" || value === null) return false;
  const { series, episode, label } = value as Partial<OpenedEpisode>;
  return (
    typeof series === "string" &&
    typeof episode === "string" &&
    typeof label?.en === "string" &&
    typeof label.zh === "string"
  );
}

/** Saved episodes, last opened first. Anything unreadable counts as empty. */
export function parseProgress(raw: string | null): OpenedEpisode[] {
  if (!raw) return [];

  try {
    const stored = JSON.parse(raw);
    if (stored?.v !== version || !Array.isArray(stored.opened)) return [];
    return stored.opened.filter(isOpenedEpisode);
  } catch {
    return [];
  }
}

/** The stored value after opening an episode, which replaces its series' last one. */
export function withOpened(raw: string | null, entry: OpenedEpisode): string {
  const others = parseProgress(raw).filter((item) => item.series !== entry.series);
  return JSON.stringify({ v: version, opened: [entry, ...others].slice(0, maxStored) });
}

/** The saved episodes that can still be watched, as links in the given language. */
export function continueItems(
  raw: string | null,
  catalogue: ContinueSeries[],
  locale: Locale,
): ContinueItem[] {
  return parseProgress(raw)
    .flatMap(({ series: slug, episode, label }) => {
      const series = catalogue.find((item) => item.slug === slug);
      if (!series?.episodes.includes(episode)) return [];

      return {
        slug,
        title: series.title,
        thumbnail: series.thumbnail,
        label: label[locale === "zh-CN" ? "zh" : "en"],
        href: `/${locale}/series/${slug}/episode/${episode}`,
      };
    })
    .slice(0, maxShown);
}

// Storage throws when the browser blocks it; watching carries on without it.

const listeners = new Set<() => void>();

export function readProgress(): string | null {
  try {
    return window.localStorage.getItem(watchProgressKey);
  } catch {
    return null;
  }
}

export function recordOpened(entry: OpenedEpisode) {
  try {
    window.localStorage.setItem(watchProgressKey, withOpened(readProgress(), entry));
  } catch {
    return;
  }
  listeners.forEach((notify) => notify());
}

export function clearProgress() {
  try {
    window.localStorage.removeItem(watchProgressKey);
  } catch {
    return;
  }
  listeners.forEach((notify) => notify());
}

/** Calls back on changes from this tab and others. */
export function subscribeToProgress(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}
