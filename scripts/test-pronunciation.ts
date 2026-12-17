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
globalThis.fetch = (async () => { calls++; return new Response(new Uint8Array([1]), { status: 200 }); }) as any;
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

globalThis.fetch = realFetch;
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
