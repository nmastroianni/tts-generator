// @ts-nocheck
// Offline tests for pronunciation markers and the SSML request. No network and
// no Azure key needed: fetch is mocked. Run with:  bun run test
import { plugin } from "bun";

// lib/azure-speech.ts imports "server-only", which only resolves inside Next.
plugin({
  name: "stub-server-only",
  setup(b) {
    b.module("server-only", () => ({ exports: {}, loader: "object" }));
  },
});

const root = new URL("..", import.meta.url).pathname;
const p = await import(`${root}lib/pronunciation.ts`);
const presetsMod = await import(`${root}lib/pronunciation-presets.ts`);
const az = await import(`${root}lib/azure-speech.ts`);
const actions = await import(`${root}app/actions.ts`);
const usageMod = await import(`${root}lib/usage.ts`);
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// Never touch the real .data folder from tests.
const usageDir = mkdtempSync(join(tmpdir(), "tts-usage-"));
usageMod.setUsageFileForTests(join(usageDir, "usage.json"));

let pass = 0;
let fail = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  cond ? pass++ : fail++;
  console.log((cond ? "PASS " : "FAIL ") + name + (extra && !cond ? "  " + extra : ""));
};

// --- markers: parsing
const t1 = "The [[content|ipa: kənˈtɛnt]] learner read the [[content|say: kon-tent]] page.";
const m1 = p.parseMarkers(t1);
ok("parses two markers", m1.length === 2 && m1[0].pron.kind === "ipa" && m1[1].pron.kind === "say");
ok("marker positions match the text", m1.every((m) => t1.slice(m.start, m.end) === m.raw));
ok("plainText restores the words", p.plainText(t1) === "The content learner read the content page.");
ok("formatMarker round-trips", p.parseMarkers(p.formatMarker("content", { kind: "ipa", value: "kənˈtɛnt" }))[0]?.word === "content");

// --- markers: malformed or hostile input stays plain text
const bad = [
  "[[content|ipa: ]]",
  "[[content|ipa: k n]]",
  "[[content|ipa: k<n]]",
  "[[content|ipa: k'n]]",
  "[[content|say: kun<script>]]",
  "[[content|say: a&b]]",
  "[[content|oops: abc]]",
  "[[|say: abc]]",
  "[[a|b|say: abc]]",
  "[[con\ntent|say: abc]]",
  "[[content|say: " + "a".repeat(61) + "]]",
  "[[content|ipa: " + "a".repeat(81) + "]]",
  "[[" + "w".repeat(61) + "|say: abc]]",
  "[[content|say: abc]",
  "[content|say: abc]]",
];
ok("malformed or hostile markers are ignored", bad.every((b) => p.parseMarkers(b).length === 0), JSON.stringify(bad.filter((b) => p.parseMarkers(b).length)));
const hostile = `[[x|say: "><script>alert(1)</script>]]`;
ok("hostile marker becomes plain text only", p.parseMarkers(hostile).length === 0);
ok("nested brackets are not markers", p.parseMarkers("[[a|say: [[b|say: c]]]]").length === 1);
ok("validateIpa accepts real IPA", ["kənˈtɛnt", "ˈkɑːn.tɛnt", "ˈrɛ.kɚd", "dɪˈzɝːt", "kloʊz"].every((v) => p.validateIpa(v) === null));
ok("validateIpa rejects spaces, digits, symbols", ["a b", "k3n", "k/n", "k<n", ""].every((v) => p.validateIpa(v) !== null));
ok("validateRespelling accepts hyphens and letters", p.validateRespelling("kun-TENT") === null && p.validateRespelling("ré-sumé") === null);
ok("validateRespelling rejects markup characters", ["a<b", "a&b", 'a"b', "a[b", "a|b"].every((v) => p.validateRespelling(v) !== null));

// --- segments
const segs = p.splitIntoSegments("a [[b|say: c]] d [[x|nope]] e");
ok("segments split around valid markers only", segs.map((s) => s.type).join(",") === "text,marker,text", segs.map((s) => s.type).join(","));
ok("literal malformed marker kept in text", segs[2].text.includes("[[x|nope]]"));

// --- sentence extraction for previews
const long = "First sentence here. The course [[content|say: kon-tent]] is ready for review today. Another sentence follows.";
const s0 = long.indexOf("[[content");
const sa = p.sentenceAround(long, s0, s0 + "[[content|say: kon-tent]]".length);
ok("sentenceAround returns just the sentence", sa.snippet === "The course [[content|say: kon-tent]] is ready for review today.", sa.snippet);
const filler = "word ".repeat(200);
const t2 = filler + "target " + filler;
const i2 = t2.indexOf("target");
const sb = p.sentenceAround(t2, i2, i2 + 6);
ok("sentenceAround respects the 300 limit and keeps the word", sb.snippet.length <= 300 && sb.snippet.includes("target"), String(sb.snippet.length));
const t3 = "x ".repeat(100) + "[[content|ipa: kənˈtɛnt]] " + "y ".repeat(100);
const i3 = t3.indexOf("[[content");
const sc = p.sentenceAround(t3, i3, i3 + 4, 150);
ok("sentenceAround never leaves half a marker", !/\[\[(?![^\]]*\]\])/.test(sc.snippet) && !/(?<!\[\[[^\]]*)\]\]/.test(sc.snippet), sc.snippet.slice(0, 60));

// --- presets
const allPresets = presetsMod.presets;
ok("every preset IPA passes validation", allPresets.every((w) => w.options.every((o) => p.validateIpa(o.ipa) === null)));
ok("every preset has two senses", allPresets.every((w) => w.options.length === 2));
ok("findPresets ignores case and punctuation", presetsMod.findPresets("Content,")?.word === "content" && presetsMod.findPresets(" READ. ")?.word === "read");
ok("findPresets returns nothing for other words", presetsMod.findPresets("course") === undefined);

// --- SSML building
const ipaSsml = az.buildSsml("Take the [[content|ipa: kənˈtɛnt]] now.", "en-US-AriaNeural");
ok("IPA marker becomes <phoneme>", ipaSsml.includes("<phoneme alphabet='ipa' ph='kənˈtɛnt'>content</phoneme>"), ipaSsml);
const saySsml = az.buildSsml("Take the [[content|say: kun-tent]] now.", "en-US-AriaNeural");
ok("respelling marker becomes <sub>", saySsml.includes("<sub alias='kun-tent'>content</sub>"), saySsml);
ok("surrounding text is preserved", ipaSsml.includes("Take the <phoneme") && ipaSsml.includes("</phoneme> now.</voice>"));
const nasty = az.buildSsml(`Tom & Jerry <b>"hi"</b> [[x|say: "><evil/>]] [[a&b|say: ok]]`, "en-US-AriaNeural");
ok("no markup injection through text or malformed markers", !nasty.includes("<evil") && !nasty.includes("<b>") && nasty.includes("&lt;evil/&gt;"), nasty);
ok("word with & is escaped inside a valid marker", nasty.includes("<sub alias='ok'>a&amp;b</sub>"), nasty);
const elementNames = [...ipaSsml.matchAll(/<\/?([a-z]+)/g)].map((m) => m[1]);
ok("only speak, voice and phoneme elements", elementNames.every((n) => ["speak", "voice", "phoneme"].includes(n)), elementNames.join(","));
ok("non-English text preserved with markers", az.buildSsml("日本語 [[café|say: ka-fay]]", "ja-JP-NanamiNeural").includes("日本語 <sub alias='ka-fay'>café</sub>"));
ok("plain text without markers unchanged in shape", az.buildSsml("Hello", "en-US-AriaNeural") === "<speak version='1.0' xml:lang='en-US'><voice name='en-US-AriaNeural'>Hello</voice></speak>");

// --- status messages and requests
ok("400 with markers gives the pronunciation message", /pronunciation fixes/.test(az.messageForStatus(400, { hasMarkers: true })));
ok("400 without markers stays generic", az.messageForStatus(400) === "Failed to generate speech. Please try again.");

process.env.AZURE_SPEECH_KEY = "SECRET-KEY-VALUE";
process.env.AZURE_SPEECH_REGION = "eastus";
const realFetch = globalThis.fetch;
let seen: any = null;
globalThis.fetch = (async (url: string, init: any) => {
  seen = { url, init };
  return new Response(new Uint8Array([0xff, 0xf3, 0x64, 0xc4]), { status: 200 });
}) as any;
const r1 = await az.synthesizeSpeech("Use the [[content|ipa: kənˈtɛnt]] here", "en-US-AriaNeural");
ok("request body carries the phoneme element", r1.success && seen.init.body.includes("<phoneme alphabet='ipa' ph='kənˈtɛnt'>content</phoneme>"));

const logs: string[] = [];
const realErr = console.error;
console.error = (...x: any[]) => logs.push(x.join(" "));
globalThis.fetch = (async () => new Response("bad phone SECRET-KEY-VALUE", { status: 400 })) as any;
const r400 = await az.synthesizeSpeech("a [[b|ipa: c]] d", "en-US-AriaNeural");
ok("Azure 400 with markers -> friendly pronunciation error", !r400.success && /pronunciation fixes/.test(r400.error) && !/SECRET|bad phone/.test(r400.error));
const r400b = await az.synthesizeSpeech("plain", "en-US-AriaNeural");
ok("Azure 400 without markers -> generic error", !r400b.success && !/pronunciation/.test(r400b.error));
console.error = realErr;
ok("logs hold only status codes", logs.every((l) => !/SECRET|bad phone/.test(l)), JSON.stringify(logs));

// --- size cap
let calls = 0;
// The voice list request is counted separately from speech requests.
let listCalls = 0;
globalThis.fetch = (async (url: any) => {
  if (String(url).includes("/voices/list")) { listCalls++; return new Response("[]", { status: 200 }); }
  calls++;
  return new Response(new Uint8Array([1]), { status: 200 });
}) as any;
const many = Array.from({ length: 190 }, (_, i) => `[[word${i}|ipa: ${"a".repeat(80)}]]`).join(" ");
const rBig = await az.synthesizeSpeech(many, "en-US-AriaNeural");
ok("oversized SSML is refused before any request", !rBig.success && calls === 0 && /too many/.test(rBig.error));

// --- actions
const tooMany = Array.from({ length: 201 }, (_, i) => `[[w|say: a]]`).join(" ");
const rMany: any = await actions.generateSpeech(tooMany, "en-US-AriaNeural");
ok("generateSpeech refuses more than 200 markers", rMany.success === false && /Too many/.test(rMany.error) && calls === 0);
const pv: any = await actions.previewSpeech("a".repeat(301), "en-US-AriaNeural");
ok("preview rejects over 300 characters", pv.success === false && calls === 0);
const pv2: any = await actions.previewSpeech("hello", "evil-voice");
ok("preview rejects an unknown voice", pv2.success === false && calls === 0);
const pv3: any = await actions.previewSpeech("   ", "en-US-AriaNeural");
ok("preview rejects empty text", pv3.success === false && calls === 0);
const pv4: any = await actions.previewSpeech("Say [[content|ipa: kənˈtɛnt]].", "en-US-AriaNeural");
ok("preview accepts a valid snippet", pv4.success === true && calls === 1);
const pv5: any = await actions.previewSpeech(5, "en-US-AriaNeural");
ok("preview rejects non-string input", pv5.success === false);

// --- voice list
const voicesMod = await import(`${root}lib/voices.ts`);
const sample = [
  { ShortName: "en-US-AriaNeural", DisplayName: "Aria", Gender: "Female", Locale: "en-US", LocaleName: "English (United States)", VoiceType: "Neural", Status: "GA" },
  { ShortName: "en-US-GuyNeural", DisplayName: "Guy", Gender: "Male", Locale: "en-US", LocaleName: "English (United States)", VoiceType: "Neural", Status: "GA" },
  { ShortName: "en-IN-NeerjaNeural", DisplayName: "Neerja", Gender: "Female", Locale: "en-IN", LocaleName: "English (India)", VoiceType: "Neural", Status: "GA" },
  { ShortName: "es-AR-ElenaNeural", DisplayName: "Elena", Gender: "Female", Locale: "es-AR", LocaleName: "Spanish (Argentina)", VoiceType: "Neural", Status: "GA" },
  { ShortName: "en-US-AvaMultilingualNeural", DisplayName: "Ava Multilingual", Gender: "Female", Locale: "en-US", VoiceType: "Neural", Status: "GA" },
  { ShortName: "en-US-Ava:DragonHDLatestNeural", DisplayName: "Ava HD", Gender: "Female", Locale: "en-US", VoiceType: "NeuralHD", Status: "GA" },
  { ShortName: "en-US-OldNeural", DisplayName: "Old", Gender: "Male", Locale: "en-US", VoiceType: "Neural", Status: "Deprecated" },
  { ShortName: "fr-FR-DeniseNeural", DisplayName: "Denise", Gender: "Female", Locale: "fr-FR", LocaleName: "French (France)", VoiceType: "Neural", Status: "GA" },
  { ShortName: "en-US-Evil'><x/>Neural", DisplayName: "Evil", Gender: "Male", Locale: "en-US", VoiceType: "Neural" },
  { ShortName: "en-GB-SoniaNeural", DisplayName: "<script>", Gender: "Female", Locale: "en-GB", LocaleName: "English (United Kingdom)", VoiceType: "Neural" },
  { ShortName: "en-US-NeutralNeural", DisplayName: "Sky", Gender: "Neutral", Locale: "en-US", VoiceType: "Neural" },
  { ShortName: "en-US-BadLocaleNeural", Locale: "xx", VoiceType: "Neural" },
  { ShortName: "en-IN-AartiIndicNeural", DisplayName: "Aarti", Gender: "Female", Locale: "en-IN", VoiceType: "Neural", Status: "GA", VoiceTag: { ModelSeries: ["Multilingual"] } },
  { ShortName: "en-US-BlueNeural", DisplayName: "Blue", Gender: "Neutral", Locale: "en-US", VoiceType: "Neural", Status: "Preview", VoiceTag: { ModelSeries: ["Monolingual"] } },
  { ShortName: "en-US-AndrewNeural", DisplayName: "Andrew", Gender: "Male", Locale: "en-US", VoiceType: "Neural", Status: "GA", VoiceTag: { ModelSeries: ["Monolingual"] }, PreviewUrl: "https://ai.azure.com/speechassetscache/ttsvoice/Masterpieces/en-US-Andrew-General-Audio.wav" },
  { ShortName: "en-US-BrianNeural", DisplayName: "Brian", Gender: "Male", Locale: "en-US", VoiceType: "Neural", Status: "GA", PreviewUrl: "https://evil.example/ttsvoice/x.wav" },
  { ShortName: "en-US-ChrisNeural", DisplayName: "Chris", Gender: "Male", Locale: "en-US", VoiceType: "Neural", Status: "GA", PreviewUrl: "https://ai.azure.com/speechassetscache/ttsvoice/../../x.wav" },
  null, 5, "x",
];
const parsed = voicesMod.parseVoiceList(sample);
const names = parsed.voices.map((v: any) => v.value);
ok("voice list keeps only English and Spanish", !names.some((n: string) => n.startsWith("fr-")) && names.includes("es-AR-ElenaNeural") && names.includes("en-IN-NeerjaNeural"));
ok("voice list drops HD, multilingual and deprecated voices", !names.some((n: string) => /HD|Multilingual|Old/.test(n)));
ok("voice list drops voices tagged multilingual and preview voices", !names.includes("en-IN-AartiIndicNeural") && !names.includes("en-US-BlueNeural") && names.includes("en-US-AndrewNeural"));
const byName = (n: string) => parsed.voices.find((v: any) => v.value === n);
ok("voice keeps Microsoft's sample clip link", byName("en-US-AndrewNeural").sampleUrl === "https://ai.azure.com/speechassetscache/ttsvoice/Masterpieces/en-US-Andrew-General-Audio.wav");
ok("sample links from other hosts or with '..' are dropped", byName("en-US-BrianNeural").sampleUrl === undefined && byName("en-US-ChrisNeural").sampleUrl === undefined && byName("en-US-AriaNeural").sampleUrl === undefined);
ok("voice list drops malformed names and locales", !names.some((n: string) => /[<>'"]|BadLocale/.test(n)));
ok("voice labels are speakable ('Aria, female')", parsed.voices.find((v: any) => v.value === "en-US-AriaNeural").label === "Aria, female");
ok("unsafe display name is replaced by the voice name", parsed.voices.find((v: any) => v.value === "en-GB-SoniaNeural").label === "Sonia, female");
ok("neutral gender gets no suffix", parsed.voices.find((v: any) => v.value === "en-US-NeutralNeural").label === "Sky");
ok("language labels are 'English, United States'", parsed.languages.find((l: any) => l.value === "en-US").label === "English, United States");
ok("en-US sorts first", parsed.languages[0].value === "en-US" && parsed.voices[0].language === "en-US");
ok("empty or non-array list is rejected", voicesMod.parseVoiceList([]) === null && voicesMod.parseVoiceList({}) === null);

const logged: string[] = [];
const realError = console.error;
console.error = (...a: any[]) => { logged.push(a.join(" ")); };
process.env.AZURE_SPEECH_KEY = "SECRET-KEY-123";
process.env.AZURE_SPEECH_REGION = "eastus";

let listUrl = "", listKey = "";
globalThis.fetch = (async (url: any, init: any) => {
  listCalls++; listUrl = String(url); listKey = init?.headers?.["Ocp-Apim-Subscription-Key"];
  return new Response(JSON.stringify(sample), { status: 200 });
}) as any;
voicesMod.resetVoiceCache(); listCalls = 0;
const live = await voicesMod.getVoices();
await voicesMod.getVoices();
ok("live list is used and cached (one request)", live.source === "live" && listCalls === 1);
ok("list request goes to the regional host with the key header", listUrl === "https://eastus.tts.speech.microsoft.com/cognitiveservices/voices/list" && listKey === "SECRET-KEY-123");

for (const [label, impl] of [
  ["401", async () => new Response("no", { status: 401 })],
  ["429", async () => new Response("no", { status: 429 })],
  ["network error", async () => { throw new TypeError("fail SECRET-KEY-123"); }],
  ["bad JSON", async () => new Response("not json", { status: 200 })],
  ["empty list", async () => new Response("[]", { status: 200 })],
] as any) {
  globalThis.fetch = impl;
  voicesMod.resetVoiceCache();
  const r = await voicesMod.getVoices();
  ok(`${label} falls back to the built-in list`, r.source === "fallback" && r.voices.some((v: any) => v.value === "en-US-AriaNeural"));
}
ok("voice list logs never contain the key", !logged.some((l) => l.includes("SECRET-KEY-123")));
// A failure is not cached for a day: the next call tries again.
voicesMod.resetVoiceCache(); listCalls = 0;
globalThis.fetch = (async () => { listCalls++; return new Response("no", { status: 500 }); }) as any;
await voicesMod.getVoices(); await voicesMod.getVoices();
ok("failure is cached only briefly and not re-requested per call", listCalls === 1);
// Actions accept a live voice and reject unknown ones.
voicesMod.resetVoiceCache();
globalThis.fetch = (async (url: any) => String(url).includes("/voices/list")
  ? new Response(JSON.stringify(sample), { status: 200 })
  : new Response(new Uint8Array([1]), { status: 200 })) as any;
const okLive: any = await actions.previewSpeech("Hola", "es-AR-ElenaNeural");
const badVoice: any = await actions.previewSpeech("Hola", "fr-FR-DeniseNeural");
ok("actions accept a voice from the live list", okLive.success === true);
ok("actions reject a voice not in the live list", badVoice.success === false && /valid voice/.test(badVoice.error));
console.error = realError;
delete process.env.AZURE_SPEECH_KEY; delete process.env.AZURE_SPEECH_REGION;

// --- usage estimate
const U = usageMod;
const usageFile = join(usageDir, "usage.json");
rmSync(usageFile, { force: true });
const dec = new Date("2026-12-17T12:00:00Z");
ok("usage starts at zero", (await U.getUsage(dec)).used === 0);
await U.recordUsage(100, dec);
await U.recordUsage(50, dec);
ok("usage adds up", (await U.getUsage(dec)).used === 150);
await Promise.all(Array.from({ length: 25 }, () => U.recordUsage(10, dec)));
ok("concurrent writes all count", (await U.getUsage(dec)).used === 400);
const jan = new Date("2027-01-01T00:00:00Z");
ok("a new month starts at zero", (await U.getUsage(jan)).used === 0);
await U.recordUsage(5, jan);
ok("old month is kept", (await U.getUsage(dec)).used === 400 && (await U.getUsage(jan)).used === 5);
ok("file holds only months and numbers", /^\{"version":1,"months":\{("\d{4}-\d{2}":\d+,?)+\}\}$/.test(readFileSync(usageFile, "utf8")));
writeFileSync(usageFile, "{not json");
ok("corrupt file counts as zero", (await U.getUsage(dec)).used === 0);
writeFileSync(usageFile, JSON.stringify({ version: 1, months: { "2026-12": -5, "2027-01": 1.5, "bad": 3, "2026-11": "9" } }));
ok("hostile values are ignored", (await U.getUsage(dec)).used === 0);
await U.recordUsage(Number.NaN, dec); await U.recordUsage(-10, dec);
ok("invalid amounts add nothing", (await U.getUsage(dec)).used === 0);
const monthsMany = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`20${String(10 + i)}-01`, 1]));
writeFileSync(usageFile, JSON.stringify({ version: 1, months: monthsMany }));
await U.recordUsage(1, dec);
ok("only the last 12 months are kept", Object.keys(JSON.parse(readFileSync(usageFile, "utf8")).months).length === 12);
ok("limit defaults to 500,000", U.monthlyLimit(undefined) === 500000 && U.monthlyLimit("abc") === 500000 && U.monthlyLimit("0") === 500000 && U.monthlyLimit("-4") === 500000 && U.monthlyLimit("1.5") === 500000);
ok("limit can be set", U.monthlyLimit("250000") === 250000);

// A save failure must not break counting or speech.
const realU = console.error; const quiet: string[] = []; console.error = (...a: any[]) => { quiet.push(a.join(" ")); };
U.setUsageFileForTests(join(usageDir, "usage.json", "nope", "x.json")); // parent is a file
const failedWrite = await U.recordUsage(7, dec);
ok("save failure does not throw", typeof failedWrite.used === "number");
U.setUsageFileForTests(usageFile);
console.error = realU;

// Billable characters and speech requests.
ok("billable count excludes the wrapper and includes markup",
  az.buildBody("Hi [[content|say: kun-tent]]").length === "Hi <sub alias='kun-tent'>content</sub>".length);
process.env.AZURE_SPEECH_KEY = "SECRET-KEY-123"; process.env.AZURE_SPEECH_REGION = "eastus";
rmSync(usageFile, { force: true });
const month = U.currentMonth();
const mkFetch = (status: number) => (async (url: any) => String(url).includes("/voices/list")
  ? new Response("[]", { status: 200 })
  : new Response(status === 200 ? new Uint8Array([1, 2]) : "no", { status })) as any;
globalThis.fetch = mkFetch(200);
const good: any = await az.synthesizeSpeech("Hello world", "en-US-AriaNeural");
ok("successful speech counts the characters", good.success && good.usage.used === 11 && (await U.getUsage()).used === 11);
for (const st of [400, 401, 429, 500]) {
  globalThis.fetch = mkFetch(st);
  await az.synthesizeSpeech("Hello world", "en-US-AriaNeural");
}
globalThis.fetch = (async () => { throw new Error("boom"); }) as any;
await az.synthesizeSpeech("Hello world", "en-US-AriaNeural");
ok("failed requests are not counted", (await U.getUsage()).used === 11);
ok("usage file never contains text, voice or key", !/Hello|Aria|SECRET/.test(readFileSync(usageFile, "utf8")));
globalThis.fetch = mkFetch(200);
const viaAction: any = await actions.previewSpeech("Hola", "en-US-AriaNeural");
ok("actions return the updated usage", viaAction.success && viaAction.usage.used === 15);
ok("getUsageAction returns the estimate", (await actions.getUsageAction()).used === 15);
delete process.env.AZURE_SPEECH_KEY; delete process.env.AZURE_SPEECH_REGION;
rmSync(usageDir, { recursive: true, force: true });

globalThis.fetch = realFetch;
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
