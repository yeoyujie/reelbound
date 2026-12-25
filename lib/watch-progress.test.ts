import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { continueItems, parseProgress, withOpened, type OpenedEpisode } from "./watch-progress.ts";

const opened = (series: string, episode: string): OpenedEpisode => ({
  series,
  episode,
  label: { en: `Episode ${episode}`, zh: `第 ${episode} 集` },
});

const history = (...entries: OpenedEpisode[]) =>
  entries.reduce<string | null>((raw, entry) => withOpened(raw, entry), null);

describe("withOpened", () => {
  it("remembers an opened episode", () => {
    assert.deepEqual(parseProgress(history(opened("nova", "3"))), [opened("nova", "3")]);
  });

  it("keeps one entry per series, with the last opened episode first", () => {
    const raw = history(opened("nova", "3"), opened("gui-xu", "s2-e1"), opened("nova", "1-10"));
    assert.deepEqual(parseProgress(raw), [opened("nova", "1-10"), opened("gui-xu", "s2-e1")]);
  });

  it("drops the oldest series beyond twelve", () => {
    const raw = history(...Array.from({ length: 14 }, (_, i) => opened(`series-${i + 1}`, "1")));
    const slugs = parseProgress(raw).map((entry) => entry.series);
    assert.equal(slugs.length, 12);
    assert.equal(slugs[0], "series-14");
    assert.equal(slugs.at(-1), "series-3");
  });

  it("starts over when the stored value is corrupt", () => {
    assert.deepEqual(parseProgress(withOpened("{oops", opened("nova", "1"))), [opened("nova", "1")]);
  });
});

describe("parseProgress", () => {
  it("treats missing, corrupt and unknown-version values as empty", () => {
    const values = [null, "", "{oops", "null", "[]", '{"v":1}', '{"v":1,"opened":{}}', '{"v":99,"opened":[]}'];
    for (const raw of values) assert.deepEqual(parseProgress(raw), [], String(raw));
  });

  it("skips malformed entries but keeps valid ones", () => {
    const raw = JSON.stringify({
      v: 1,
      opened: [null, 7, { series: "nova" }, { series: "nova", episode: "2", label: { en: "x" } }, opened("gui-xu", "4")],
    });
    assert.deepEqual(parseProgress(raw), [opened("gui-xu", "4")]);
  });
});

describe("continueItems", () => {
  const catalogue = [
    { slug: "nova", title: "Nova", thumbnail: "/nova.png", episodes: ["1", "2"] },
    { slug: "gui-xu", title: "归墟", episodes: ["1", "s2-e1"] },
  ];

  it("links saved episodes with their label in the current language", () => {
    const raw = history(opened("nova", "2"), opened("gui-xu", "s2-e1"));
    assert.deepEqual(continueItems(raw, catalogue, "zh-CN"), [
      { slug: "gui-xu", title: "归墟", thumbnail: undefined, label: "第 s2-e1 集", href: "/zh-CN/series/gui-xu/episode/s2-e1" },
      { slug: "nova", title: "Nova", thumbnail: "/nova.png", label: "第 2 集", href: "/zh-CN/series/nova/episode/2" },
    ]);
    assert.equal(continueItems(raw, catalogue, "en")[1].label, "Episode 2");
  });

  it("leaves out series and episodes that left the catalogue", () => {
    const raw = history(opened("nova", "2"), opened("gone", "1"), opened("gui-xu", "9"));
    assert.deepEqual(continueItems(raw, catalogue, "en").map((item) => item.slug), ["nova"]);
  });

  it("shows at most four, without withdrawn ones using up a place", () => {
    const many = ["a", "b", "c", "d", "e"].map((slug) => ({ slug, title: slug, episodes: ["1"] }));
    const raw = history(...many.map(({ slug }) => opened(slug, "1")), opened("gone", "1"));
    assert.deepEqual(continueItems(raw, many, "en").map((item) => item.slug), ["e", "d", "c", "b"]);
  });
});
