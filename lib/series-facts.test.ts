import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Series } from "@/data/series";
import { TheAgeOfNewSpecies } from "../data/series/gui-xu.ts";
import { TheLaidOffGirl } from "../data/series/bei-cai-diao-de-nv-hai.ts";
import { countEpisodes, seriesFacts } from "./series-facts.ts";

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
