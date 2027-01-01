"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../assets/kt-search-core.js");

const site = path.resolve(__dirname, "..");
const read = file => JSON.parse(fs.readFileSync(path.join(site, file), "utf8"));
const aliases = read("scripts/search_aliases.json");
const corpus = read("scripts/search_cases.json");
const records = {
  zh: read("_site/kt-search.json"),
  en: read("_site/en/kt-search.json"),
};
const browserLike = {};
vm.runInNewContext(fs.readFileSync(path.join(site, "assets/kt-search-core.js"), "utf8"), browserLike);
assert.equal(typeof browserLike.KTSearchCore.search, "function");
const prepared = Object.fromEntries(Object.entries(records).map(([locale, rows]) => [locale, core.prepare(rows, aliases, locale)]));

assert.equal(core.normalize("  ＡＲＩＳ，  Day   7  "), "aris day 7");
assert.equal(core.normalize("I’ll top"), core.normalize("I'll top"));
assert.equal(core.normalize("Sure, why not."), core.normalize("Sure why not"));
assert.equal(core.normalize("???"), "???");
assert.deepEqual(core.parseQuery("??? Memories", aliases, "en").tokens, ["???", "memories"]);
assert.deepEqual(core.parseQuery("Redroot Wilds", aliases, "en").concepts, ["region:redroot-wilds"]);
assert.deepEqual(core.parseQuery("红根镇荒野", aliases, "zh").concepts, ["region:redroot-wilds"]);
assert.deepEqual(core.parseQuery("Redroot", aliases, "en").concepts, ["region:redroot"]);
assert.deepEqual(core.parseQuery("红根镇", aliases, "zh").concepts, ["region:redroot"]);
const mixed = core.parseQuery("红根镇荒野Codex", aliases, "zh");
assert.deepEqual(mixed.concepts, ["region:redroot-wilds"]);
assert.deepEqual(mixed.tokens, ["codex"]);
const fallback = core.parseQuery("未知汉字串Macsen", aliases, "zh", { segmenter: false });
assert.deepEqual(fallback.tokens, ["未知汉字串", "macsen"]);
const fallbackPool = core.prepare(records.zh, aliases, "zh", { segmenter: false });
assert(core.search(fallbackPool, "Macsen").length > 0);
assert.equal(core.search(fallbackPool, "未知汉字串Macsen").length, 0);
assert.deepEqual(core.search(prepared.en, "  "), []);

// Exact cast names remain first even when world articles mention those people.
for (const locale of ["zh", "en"]) {
  const cast = read("scripts/profiles/" + locale + ".json");
  const profiles = records[locale].filter(row => row.type === "profile");
  assert.equal(Object.keys(cast.people).length, 16);
  assert.equal(profiles.length, 18);
  const names = Object.values(cast.people).flatMap(p => [p.name, p.full].filter(Boolean));
  for (const [id, person] of Object.entries(cast.people)) {
    for (const term of [person.name, person.full, id === "dion" && "Dion"].filter(Boolean)) {
      const [hit] = core.search(prepared[locale], term);
      assert.equal(hit.href, "guide/profiles.html#" + id);
      assert(names.includes(hit.text) || hit.text === "Dion");
    }
  }
}

for (const locale of ["zh", "en"]) {
  const prefix = locale === "en" ? "_site/en/" : "_site/";
  const profiles = core.prepareReader(read(prefix + "kt-people.json"), "profile");
  const world = core.prepareReader(read(prefix + "kt-world.json"), "world");
  const find = term => core.searchGuide(prepared[locale], term, profiles, world);
  const en = locale === "en";
  assert.equal(find(en ? "World Map" : "大陆地图")[0].href, "guide/atlas.html");
  assert.equal(find(en ? "World Guide" : "世界志")[0].href, "guide/world.html");
  assert.equal(find("Naladzir")[0].href, "guide/world.html#naladzir");
  assert.equal(find("Macsen")[0].href, "guide/profiles.html#macsen");
  const city = find(en ? "Aris" : "阿瑞斯");
  assert.equal(city[0].href, "guide/aris.html");
  assert(city.slice(0, 3).some(r => r.href === "guide/world.html#aris"));
  assert(city.length <= 24);
  const phrase = en ? "a star and a circle" : "星形和圆形两枚徽记";
  const hit = find(phrase).find(r => r.href === "guide/world.html#scrolls/r3");
  assert(hit && hit.text.includes(phrase), locale + ": search scrolls by paragraph");
  const joined = world.find(row => row.text.length > (en ? 260 : 150));
  const boundary = en ? 220 : 120;
  const split = joined.text.slice(boundary - 14, boundary + 14);
  assert(find(split).some(r => r.href === joined.href), locale + ": search across chunk boundary");
}

const categories = {};
const pairs = new Map();
const caseIds = new Set();
let checked = 0;
for (const test of corpus.cases) {
  assert.equal(typeof test.id, "string");
  assert(!caseIds.has(test.id), `duplicate case ${test.id}`);
  caseIds.add(test.id);
  assert(["zh", "en"].includes(test.locale), test.id);
  assert.equal(typeof test.query, "string", test.id);
  assert.equal(typeof test.category, "string", test.id);
  categories[test.category] = (categories[test.category] || 0) + 1;
  const pool = prepared[test.locale];
  const result = core.search(pool, test.query, { limit: records[test.locale].length });
  const ids = result.map(record => record.objectID);
  const context = `${test.id} (${test.locale}, ${JSON.stringify(test.query)})`;
  assert.deepEqual(result, core.search(pool, test.query, { limit: records[test.locale].length }), `nondeterministic ${context}`);
  assert(result.every(record => Object.keys(record).sort().join() === "href,objectID,section,text,title,type"), context);
  if (test.none) assert.equal(ids.length, 0, context);
  if (test.top) assert.equal(ids[0], test.top, `${context}: got ${ids.slice(0, 5).join(", ")}`);
  if (test.excludeTop) assert.notEqual(ids[0], test.excludeTop, context);
  if (test.within) assert(ids.slice(0, test.within.n).includes(test.within.id), `${context}: missing ${test.within.id} in ${ids.slice(0, test.within.n)}`);
  if (test.allWithin) for (const id of test.allWithin.ids) {
    assert(ids.slice(0, test.allWithin.n).includes(id), `${context}: missing ${id} in ${ids.slice(0, test.allWithin.n)}`);
  }
  if (test.pair) {
    const group = pairs.get(test.pair) || [];
    group.push({ locale: test.locale, expected: test.top || test.within?.id || test.allWithin?.ids.join("|") });
    pairs.set(test.pair, group);
  }
  checked++;
}

for (const [name, group] of pairs) {
  assert.equal(group.length, 2, `pair ${name} needs ZH and EN`);
  assert.deepEqual(group.map(value => value.locale).sort(), ["en", "zh"], name);
  assert.equal(group[0].expected, group[1].expected, `paired target mismatch: ${name}`);
}
for (const [locale, negative, parts] of [
  ["en", "Macsen Hydronetics", ["Macsen", "Hydronetics"]],
  ["en", "Spiceport Dreadstones", ["Spiceport", "Dreadstones"]],
  ["en", "Species Timeline", ["Species", "Timeline"]],
  ["zh", "蓝叶森林 Prologue", ["蓝叶森林", "Prologue"]],
]) {
  assert(parts.every(part => core.search(prepared[locale], part).length > 0), `AND premise missing: ${negative}`);
  assert.equal(core.search(prepared[locale], negative).length, 0, `OR leakage: ${negative}`);
}
const repeated = core.search(prepared.en, "Redroot Wilds Day 8 Memories", { limit: 30 });
assert(repeated.some(record => record.objectID === "memory:redroot-wilds-memories:4"));
assert(repeated.some(record => record.objectID === "memory:redroot-wilds-memories:5"));
const ranked = core.search(prepared.en, "People Macsen", { detailed: true });
assert(ranked.length > 0 && Number.isFinite(ranked[0].score));
assert.equal(ranked[0].record.objectID, "codex:codex-people:5");

for (let pass = 0; pass < 3; pass++) {
  for (const test of corpus.cases) {
    const a = core.search(prepared[test.locale], test.query, { limit: 246 }).map(record => record.objectID);
    const b = core.search(core.prepare(records[test.locale], aliases, test.locale), test.query, { limit: 246 }).map(record => record.objectID);
    assert.deepEqual(a, b, `reprepare determinism ${test.id} pass ${pass}`);
  }
}

console.log(`Search core: PASS cases=${checked} categories=${JSON.stringify(categories)}`);
console.log(`Bilingual paired cases=${pairs.size} failures=0; AND, alias, fallback, literal ???, and 3 reprepare passes PASS`);
