import "server-only";

// Azure AI Speech text to speech, called through the documented REST API.
// Server-side only: the subscription key must never reach the browser.
// See docs/prototype/azure-prototype.md for setup and free-tier limits.

import { splitIntoSegments } from "@/lib/pronunciation";
import { recordUsage, type Usage } from "@/lib/usage";

const OUTPUT_FORMAT = "audio-24khz-96kbitrate-mono-mp3";
const TIMEOUT_MS = 30_000;
/** Upper bound on the SSML request, so markup cannot inflate a request. */
const MAX_SSML_LENGTH = 20_000;

export type SpeechResult =
  | { success: true; audio: string; usage: Usage }
  | { success: false; error: string };

/** Escape text for use inside an XML element, and drop characters XML forbids. */
export function escapeXml(value: string): string {
  return value
    // Control characters (other than tab, newline, carriage return) are invalid in XML.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** "en-US-AriaNeural" -> "en-US". Falls back to en-US for unexpected names. */
export function voiceLanguage(voice: string): string {
  return /^([a-z]{2,3}-[A-Z]{2})-/.exec(voice)?.[1] ?? "en-US";
}

/**
 * The user's text is placed inside markup, so every piece is escaped.
 * Pronunciation markers ([[word|say: ...]] or [[word|ipa: ...]]) become
 * <sub> (respelling) or <phoneme> (IPA) elements. Malformed markers stay
 * plain text, so they can never become markup.
 */
export function buildBody(text: string): string {
  return splitIntoSegments(text)
    .map((segment) => {
      if (segment.type === "text") return escapeXml(segment.text);
      const word = escapeXml(segment.word);
      const value = escapeXml(segment.pron.value);
      return segment.pron.kind === "ipa"
        ? `<phoneme alphabet='ipa' ph='${value}'>${word}</phoneme>`
        : `<sub alias='${value}'>${word}</sub>`;
    })
    .join("");
}

export function buildSsml(text: string, voice: string): string {
  return (
    `<speak version='1.0' xml:lang='${escapeXml(voiceLanguage(voice))}'>` +
    `<voice name='${escapeXml(voice)}'>${buildBody(text)}</voice>` +
    `</speak>`
  );
}

export function readConfig():
  | { ok: true; key: string; region: string }
  | { ok: false } {
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  // The region becomes part of the host name, so only accept plain region ids.
  if (!key || !region || !/^[a-z0-9]+$/i.test(region)) {
    console.error(
      "Azure Speech is not configured: set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in .env.local"
    );
    return { ok: false };
  }
  return { ok: true, key, region };
}

/** Maps an HTTP status to a message that is safe to show the user. */
export function messageForStatus(
  status: number,
  options: { hasMarkers?: boolean } = {}
): string {
  if (status === 400 && options.hasMarkers) {
    return "The speech service could not apply one of the pronunciation fixes. Check the IPA symbols, or try a plain respelling instead.";
  }
  if (status === 401 || status === 403) {
    return "The speech service is not configured correctly. Please contact the administrator.";
  }
  if (status === 429) {
    return "The speech service is busy or the free monthly quota has been reached. Please try again later.";
  }
  return "Failed to generate speech. Please try again.";
}

export async function synthesizeSpeech(
  text: string,
  voice: string
): Promise<SpeechResult> {
  const config = readConfig();
  if (!config.ok) {
    return {
      success: false,
      error: "The speech service is not configured. Please contact the administrator.",
    };
  }

  const ssml = buildSsml(text, voice);
  if (ssml.length > MAX_SSML_LENGTH) {
    return {
      success: false,
      error: "This text has too many pronunciation fixes. Remove some and try again.",
    };
  }
  const hasMarkers = splitIntoSegments(text).some((x) => x.type === "marker");

  try {
    const response = await fetch(
      `https://${config.region}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": config.key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": OUTPUT_FORMAT,
          "User-Agent": "tts-generator-prototype",
        },
        body: ssml,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      // Log only the status. Never log the text, the key, or the response body.
      console.error("Azure Speech error: HTTP", response.status);
      return {
        success: false,
        error: messageForStatus(response.status, { hasMarkers }),
      };
    }

    const audio = Buffer.from(await response.arrayBuffer());
    if (audio.length === 0) {
      console.error("Azure Speech error: empty audio response");
      return { success: false, error: messageForStatus(500) };
    }
    // Azure bills the characters sent (markup included, the speak and voice
    // tags excepted). Only successful requests are counted.
    const usage = await recordUsage(buildBody(text).length);
    return { success: true, audio: audio.toString("base64"), usage };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    console.error(
      "Azure Speech request failed:",
      error instanceof Error ? error.name : "unknown error"
    );
    return {
      success: false,
      error: timedOut
        ? "The speech service took too long to respond. Please try again."
        : messageForStatus(500),
    };
  }
}
