"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { EpisodeVideoSource } from "@/data/series";

const MIN_LAYOUT_WIDTH = 800;
const MAX_LAYOUT_WIDTH = 1920;

type VideoPlayerProps = {
  source: EpisodeVideoSource;
  title: string;
};

export function VideoPlayer({ source, title }: VideoPlayerProps) {
  const reportedWidth = source.videoWidth ?? 720;
  const reportedHeight = source.videoHeight ?? 1280;
  // Constrain ratios above 2:1 to a standard 16:9 player viewport.
  const useStandardWideViewport = reportedWidth / reportedHeight > 2;
  const aspectRatio = useStandardWideViewport
    ? 16 / 9
    : reportedWidth / reportedHeight;
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [columnWidth, setColumnWidth] = useState(0);
  const [scale, setScale] = useState(0);
  // Lay the iframe out at the column's width so Douyin's controls render near
  // their native size. Narrow frames are laid out wider and scaled down because
  // Douyin's player falls back to a cramped mobile layout below ~730 px. The
  // upper bound keeps large frames from exhausting memory on iOS.
  const videoWidth = Math.min(
    Math.max(columnWidth, MIN_LAYOUT_WIDTH),
    MAX_LAYOUT_WIDTH,
  );
  const videoHeight = videoWidth / aspectRatio;
  const iframeHeight = Math.ceil(videoHeight) + 48;
  // Douyin draws nothing below its 35 px controls, so the frame's white
  // background shows there. Round the crop down so no sliver of it is visible.
  const visibleIframeHeight = Math.floor(videoHeight + 35);
  const playerUrl = new URL("https://open.douyin.com/player/video");
  playerUrl.searchParams.set("vid", source.videoId);
  playerUrl.searchParams.set("autoplay", "1");
  const playerSrc = playerUrl.toString();

  useLayoutEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    if (iframe.src !== playerSrc) iframe.src = playerSrc;

    // Hidden routes stay mounted, unload the player to stop playback.
    return () => {
      iframe.src = "about:blank";
    };
  }, [playerSrc]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateScale = () => {
      const { width, height } = stage.getBoundingClientRect();
      setScale(Math.min(width / videoWidth, height / visibleIframeHeight));
      // Column width does not depend on the player, unlike the stage's.
      setColumnWidth(Math.round(stage.parentElement?.clientWidth ?? width));
    };

    const observer = new ResizeObserver(updateScale);
    observer.observe(stage);
    if (stage.parentElement) observer.observe(stage.parentElement);
    window.addEventListener("resize", updateScale);
    updateScale();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [videoWidth, visibleIframeHeight]);

  return (
    <div
      ref={stageRef}
      className="douyin-player-stage"
      style={{ "--iframe-ratio": videoWidth / visibleIframeHeight } as CSSProperties}
    >
      <div
        className="douyin-frame"
        style={{ width: videoWidth * scale, height: visibleIframeHeight * scale }}
      >
        <iframe
          className="douyin-player"
          ref={iframeRef}
          src={playerSrc}
          title={`Douyin video: ${title}`}
          width={videoWidth}
          height={iframeHeight}
          style={{
            width: videoWidth,
            height: iframeHeight,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            visibility: scale > 0 ? "visible" : "hidden",
          } as CSSProperties}
          // Leaves out top navigation, so the player can't send this tab elsewhere.
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-presentation"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          scrolling="no"
          referrerPolicy="unsafe-url"
          allowFullScreen
        />
      </div>
    </div>
  );
}
