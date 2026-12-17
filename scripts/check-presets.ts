// @ts-nocheck
// Sends every preset pronunciation to Azure and reports whether it was accepted.
// Run it yourself, with your key in .env.local:  bun run check-presets
//
// It prints only the preset id and PASS/FAIL (plus the app's own error message).
// It never prints your key, and the audio is discarded. Each preset is one
// short request, spaced out to stay under the free tier's 20-per-minute limit.
import { plugin } from "bun";

plugin({
  name: "stub-server-only",
  setup(b) {
    b.module("server-only", () => ({ exports: {}, loader: "object" }));
  },
});

const root = new URL("..", import.meta.url).pathname;
const { presets } = await import(`${root}lib/pronunciation-presets.ts`);
const { formatMarker } = await import(`${root}lib/pronunciation.ts`);
const { synthesizeSpeech } = await import(`${root}lib/azure-speech.ts`);

const VOICE = "en-US-AriaNeural";
let failed = 0;
let total = 0;

for (const entry of presets) {
  for (const o of entry.options) {
    total++;
    const marker = formatMarker(entry.word, { kind: "ipa", value: o.ipa });
    const result = await synthesizeSpeech(marker, VOICE);
    if (result.success) {
      console.log(`PASS ${o.id}`);
    } else {
      failed++;
      console.log(`FAIL ${o.id}: ${result.error}`);
    }
    await new Promise((r) => setTimeout(r, 3500));
  }
}

console.log(`\n${total - failed} of ${total} accepted by Azure.`);
console.log("Accepted does not mean correct: listen to each one with Preview.");
process.exit(failed ? 1 : 0);
