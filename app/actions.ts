"use server";

import { MAX_TEXT_LENGTH, allVoices } from "@/lib/tts-options";
import { synthesizeSpeech } from "@/lib/azure-speech";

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
  if (typeof voice !== "string" || !allVoices.some((v) => v.value === voice)) {
    return { success: false, error: "Please select a valid voice." } as const;
  }

  return synthesizeSpeech(text, voice);
}
