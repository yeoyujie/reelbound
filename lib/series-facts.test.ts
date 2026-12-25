import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Series } from "@/data/series";
import { TheAgeOfNewSpecies } from "../data/series/gui-xu.ts";
import { TheLaidOffGirl } from "../data/series/bei-cai-diao-de-nv-hai.ts";
import { countEpisodes, seriesBadge, seriesFacts } from "./series-facts.ts";

function series(episodes: Series["episodes"]): Series {
  return {
    slug: "test",
    title: { en: "Test", zh: "测试" },
    description: { en: "Test.", zh: "测试。" },
    episodes,
  };
}

describe("countEpisodes", () => {
  it("leaves out specials and compilations", () => {
    // 28 videos: 22 episodes, 4 specials and 2 compilations.
    assert.equal(countEpisodes(TheLaidOffGirl), 22);
  });

  it("counts every season", () => {
    assert.equal(countEpisodes(TheAgeOfNewSpecies), 26);
  });

  it("counts a split episode once", () => {
    const split = series([
      { videoId: "1" },
      { videoId: "2", part: 1 },
      { videoId: "3", part: 2 },
      { videoId: "4" },
    ]);
    assert.equal(countEpisodes(split), 3);
  });

  it("falls back to the number of videos when there are no regular episodes", () => {
    assert.equal(countEpisodes(series([{ videoId: "1", kind: "compilation" }])), 1);
  });
});

describe("seriesFacts", () => {
  it("names the seasons only when there are several", () => {
    assert.equal(seriesFacts(TheAgeOfNewSpecies, "en"), "2\u00a0seasons · 26\u00a0episodes");
    assert.equal(seriesFacts(TheAgeOfNewSpecies, "zh-CN"), "2\u00a0季 · 26\u00a0集");
    assert.equal(seriesFacts(series([{ videoId: "1" }, { videoId: "2" }]), "en"), "2\u00a0episodes");
  });

  it("uses the singular for one episode", () => {
    assert.equal(seriesFacts(series([{ videoId: "1" }]), "en"), "1\u00a0episode");
  });
});

describe("seriesBadge", () => {
  // Infinite Revival's episode 77, uploaded on 2026-12-20.
  const videoId = "7721308047812906294";
  const earlierVideoId = "7650427585301630208";
  const december = (day: number) => Date.UTC(2026, 11, day, 23);

  it("marks a new episode for a week after its upload", () => {
    assert.equal(seriesBadge(series([{ videoId }]), december(22)), "new-episode");
    assert.equal(seriesBadge(series([{ videoId }]), december(29)), undefined);
  });

  it("ignores new compilations, which hold nothing new", () => {
    const recut = series([{ videoId: earlierVideoId }, { videoId, kind: "compilation" }]);
    assert.equal(seriesBadge(recut, december(22)), undefined);
  });

  it("marks a complete series once its last episode is no longer new", () => {
    const complete: Series = { ...series([{ videoId }]), complete: true };
    assert.equal(seriesBadge(complete, december(22)), "new-episode");
    assert.equal(seriesBadge(complete, december(29)), "complete");
  });

  it("marks a finished season only while it is the latest one", () => {
    const first = { videoId: earlierVideoId };
    const finished: Series = { ...series([first]), completeSeason: 1 };
    assert.equal(seriesBadge(finished, december(29)), "season-complete");

    const renewed: Series = { ...finished, episodes: [first, { ...first, season: 2 }] };
    assert.equal(seriesBadge(renewed, december(29)), undefined);
  });
});
