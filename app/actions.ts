"use server";

import { MAX_TEXT_LENGTH } from "@/lib/tts-options";
import { getVoices } from "@/lib/voices";
import { getUsage } from "@/lib/usage";
import { synthesizeSpeech } from "@/lib/azure-speech";
import { MAX_MARKERS, SNIPPET_MAX, parseMarkers } from "@/lib/pronunciation";

// The allowlist is the voice list the page offers (cached, so this is cheap).
async function isKnownVoice(voice: unknown): Promise<boolean> {
  if (typeof voice !== "string") return false;
  const { voices } = await getVoices();
  return voices.some((v) => v.value === voice);
}

// Server actions are reachable as HTTP endpoints, so inputs are re-validated
// here rather than trusting the client-side form schema.
export async function generateSpeech(text: unknown, voice: unknown) {
  if (typeof text !== "string" || text.trim().length === 0) {
    return { success: false, error: "Please enter some text." } as const;
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return {
      success: false,
      error: `Text is too long. The limit is ${MAX_TEXT_LENGTH} characters.`,
    } as const;
  }
  if (typeof voice !== "string" || !(await isKnownVoice(voice))) {
    return { success: false, error: "Please select a valid voice." } as const;
  }

  if (parseMarkers(text).length > MAX_MARKERS) {
    return {
      success: false,
      error: `Too many pronunciation fixes. The limit is ${MAX_MARKERS} per script.`,
    } as const;
  }

  return synthesizeSpeech(text, voice);
}

// A short clip so a designer can check one word in its sentence without
// generating the whole script. Same validation, much smaller limit.
export async function previewSpeech(snippet: unknown, voice: unknown) {
  if (typeof snippet !== "string" || snippet.trim().length === 0) {
    return { success: false, error: "Select a word to preview." } as const;
  }
  if (snippet.length > SNIPPET_MAX) {
    return {
      success: false,
      error: `Previews are limited to ${SNIPPET_MAX} characters.`,
    } as const;
  }
  if (typeof voice !== "string" || !(await isKnownVoice(voice))) {
    return { success: false, error: "Please select a valid voice." } as const;
  }
  return synthesizeSpeech(snippet, voice);
}

// For refreshing the usage estimate (for example at the start of a new month).
export async function getUsageAction() {
  return getUsage();
}
