"use client";

import { useEffect } from "react";
import { recordOpened, type OpenedEpisode } from "@/lib/watch-progress";

/** Remembers the open episode in this browser, for the homepage's continue row. */
export function WatchProgressRecorder({ series, episode, label }: OpenedEpisode) {
  const { en, zh } = label;

  useEffect(() => {
    recordOpened({ series, episode, label: { en, zh } });
  }, [series, episode, en, zh]);

  return null;
}
