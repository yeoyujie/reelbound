"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { InlineScript } from "@/components/inline-script";
import type { Locale } from "@/lib/i18n";
import {
  clearProgress,
  continueItems,
  readProgress,
  subscribeToProgress,
  watchProgressKey,
  type ContinueSeries,
} from "@/lib/watch-progress";

type ContinueWatchingRowProps = {
  locale: Locale;
  catalogue: ContinueSeries[];
  dictionary: {
    heading: string;
    note: string;
    clear: string;
    clearLabel: string;
    cleared: string;
  };
};

// Runs before first paint, so returning visitors get the row's space held open
// instead of watching the catalogue jump down once React hydrates.
const reserveSpace = `(function(s){try{if(localStorage.getItem("${watchProgressKey}"))s.parentElement.setAttribute("data-reserved","")}catch(e){}})(document.currentScript)`;

export function ContinueWatchingRow({ locale, catalogue, dictionary }: ContinueWatchingRowProps) {
  // Undefined only while prerendering and hydrating, when storage is unknown.
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribeToProgress,
    readProgress,
    () => undefined,
  );
  const items = useMemo(
    () => continueItems(raw ?? null, catalogue, locale),
    [raw, catalogue, locale],
  );
  const [cleared, setCleared] = useState(false);
  const clearedRef = useRef<HTMLParagraphElement>(null);

  if (raw === undefined) {
    return (
      <div className="continue-placeholder" suppressHydrationWarning>
        <InlineScript html={reserveSpace} />
      </div>
    );
  }

  if (items.length === 0) {
    return cleared ? (
      <p className="visually-hidden" role="status" tabIndex={-1} ref={clearedRef}>
        {dictionary.cleared}
      </p>
    ) : null;
  }

  function clear() {
    // The button disappears with the row, so hand keyboard focus on from here.
    flushSync(() => {
      setCleared(true);
      clearProgress();
    });
    clearedRef.current?.focus({ preventScroll: true });
  }

  return (
    <section className="continue-section" aria-labelledby="continue-heading">
      <div className="continue-heading">
        <h2 id="continue-heading">{dictionary.heading}</h2>
        <p>{dictionary.note}</p>
        <button type="button" aria-label={dictionary.clearLabel} onClick={clear}>
          {dictionary.clear}
        </button>
      </div>
      <ul className="continue-list">
        {items.map((item) => (
          <li key={item.slug}>
            <Link className="continue-item" href={item.href}>
              <span className="continue-artwork" aria-hidden="true">
                {item.thumbnail ? (
                  <Image src={item.thumbnail} alt="" fill sizes="64px" />
                ) : (
                  item.title.slice(0, 1)
                )}
              </span>
              <span className="continue-copy">
                <span className="continue-title">{item.title}</span>
                <span className="continue-episode">{item.label}</span>
              </span>
              <svg className="continue-play" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 3.5v9l7.5-4.5z" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
