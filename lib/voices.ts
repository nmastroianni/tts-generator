import "server-only";
import { readConfig } from "@/lib/azure-speech";
import {
  fallbackLanguages,
  fallbackVoices,
  type Language,
  type Voice,
} from "@/lib/tts-options";

// The voice and language lists come from the speech service for this
// resource's region, so new voices appear without a code change.
// Only the language prefixes below are offered. Add one to widen the scope.
export const LANGUAGE_PREFIXES = ["en", "es"];

const LIVE_TTL_MS = 24 * 60 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 10_000;

export type VoiceCatalog = {
  voices: Voice[];
  languages: Language[];
  source: "live" | "fallback";
};

const FALLBACK: VoiceCatalog = {
  voices: fallbackVoices,
  languages: fallbackLanguages,
  source: "fallback",
};

// Strict shapes: anything else in the response is dropped, so an unexpected
// value can never reach a form control or the speech markup.
const SHORT_NAME_RE = /^([a-z]{2,3})-[A-Z]{2}-[A-Za-z]+Neural$/;
const LOCALE_RE = /^[a-z]{2,3}-[A-Z]{2}$/;
// Microsoft's own sample clips. Only this host and shape are accepted, so the
// page never loads audio from anywhere the voice list happens to name.
const SAMPLE_URL_RE =
  /^https:\/\/ai\.azure\.com\/speechassetscache\/ttsvoice\/[A-Za-z0-9_\-\/]{1,200}\.wav$/;
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'\-]{0,39}$/u;

type Raw = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** "English (United States)" -> "English, United States". */
function languageLabel(localeName: string, locale: string): string {
  const m = /^([^()]{1,40}) \(([^()]{1,60})\)$/.exec(localeName.trim());
  if (m && /^[\p{L}\p{M} .'\-]+$/u.test(m[1] + m[2])) return `${m[1]}, ${m[2]}`;
  return locale;
}

export function parseVoiceList(data: unknown): VoiceCatalog | null {
  if (!Array.isArray(data)) return null;

  const voices: Voice[] = [];
  const languageNames = new Map<string, string>();

  for (const item of data as Raw[]) {
    if (!item || typeof item !== "object") continue;
    const shortName = str(item.ShortName);
    const locale = str(item.Locale);
    const nameMatch = SHORT_NAME_RE.exec(shortName);
    if (!nameMatch || !LOCALE_RE.test(locale) || !shortName.startsWith(`${locale}-`)) continue;
    if (!LANGUAGE_PREFIXES.includes(nameMatch[1])) continue;
    // Standard neural voices only. HD and multilingual voices can differ in
    // what markup they accept (the pronunciation fixes need <phoneme>).
    if (item.VoiceType !== undefined && item.VoiceType !== "Neural") continue;
    if (/Multilingual|HD/.test(shortName)) continue;
    // Some multilingual voices (such as the en-IN "Indic" ones) lack the word
    // in their name, so also check the model tag when the service sends one.
    const tag = item.VoiceTag as Raw | undefined;
    const series = tag && Array.isArray(tag.ModelSeries) ? tag.ModelSeries : null;
    if (series && !series.every((s) => s === "Monolingual")) continue;
    // Generally available voices only: preview voices can change or disappear.
    const status = str(item.Status).toLowerCase();
    if (status !== "" && status !== "ga") continue;

    const given = str(item.DisplayName);
    const base = shortName.slice(locale.length + 1).replace(/Neural$/, "");
    const name = NAME_RE.test(given) ? given : base;
    const gender = str(item.Gender).toLowerCase();
    const label = gender === "female" || gender === "male" ? `${name}, ${gender}` : name;

    const sample = str(item.PreviewUrl);
    voices.push({
      value: shortName,
      label,
      language: locale,
      ...(SAMPLE_URL_RE.test(sample) && !sample.includes("..")
        ? { sampleUrl: sample }
        : {}),
    });
    if (!languageNames.has(locale)) {
      languageNames.set(locale, languageLabel(str(item.LocaleName), locale));
    }
  }

  if (voices.length === 0) return null;

  const rank = (locale: string) => (locale === "en-US" ? 0 : 1);
  const byLocale = (a: string, b: string) =>
    rank(a) - rank(b) || a.localeCompare(b);

  voices.sort(
    (a, b) => byLocale(a.language, b.language) || a.label.localeCompare(b.label)
  );
  const languages = [...languageNames.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => byLocale(a.value, b.value));

  return { voices, languages, source: "live" };
}

let cached: { catalog: VoiceCatalog; expires: number } | null = null;
let inFlight: Promise<VoiceCatalog> | null = null;

/** For tests. */
export function resetVoiceCache() {
  cached = null;
  inFlight = null;
}

async function load(): Promise<VoiceCatalog> {
  const config = readConfig();
  if (!config.ok) return FALLBACK;
  try {
    const response = await fetch(
      `https://${config.region}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
      {
        headers: {
          "Ocp-Apim-Subscription-Key": config.key,
          "User-Agent": "tts-generator-prototype",
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!response.ok) {
      console.error("Azure voice list error: HTTP", response.status);
      return FALLBACK;
    }
    return parseVoiceList(await response.json()) ?? FALLBACK;
  } catch (error) {
    console.error(
      "Azure voice list request failed:",
      error instanceof Error ? error.name : "unknown error"
    );
    return FALLBACK;
  }
}

/** The voices and languages to offer. Never throws; falls back to a built-in list. */
export async function getVoices(): Promise<VoiceCatalog> {
  const now = Date.now();
  if (cached && cached.expires > now) return cached.catalog;
  inFlight ??= load()
    .then((catalog) => {
      cached = {
        catalog,
        expires:
          Date.now() +
          (catalog.source === "live" ? LIVE_TTL_MS : RETRY_AFTER_FAILURE_MS),
      };
      return catalog;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
