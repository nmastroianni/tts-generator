"use server";

import { EdgeTTS } from "@andresaya/edge-tts";
import { MAX_TEXT_LENGTH, allVoices } from "@/lib/tts-options";

// Server actions are reachable as HTTP endpoints, so inputs are re-validated
// here rather than trusting the client-side form schema.
export async function generateSpeech(text: unknown, voice: unknown) {
  if (typeof text !== "string" || text.trim().length === 0) {
    return { success: false, error: "Please enter some text." };
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return {
      success: false,
      error: `Text is too long. The limit is ${MAX_TEXT_LENGTH} characters.`,
    };
  }
  if (typeof voice !== "string" || !allVoices.some((v) => v.value === voice)) {
    return { success: false, error: "Please select a valid voice." };
  }

  try {
    const tts = new EdgeTTS();

    const chunks = [];
    for await (const chunk of tts.synthesizeStream(text, voice)) {
      chunks.push(chunk);
    }
    const audioBuffer = Buffer.concat(chunks);

    // Convert the audio data to base64
    const base64Audio = audioBuffer.toString("base64");

    return {
      success: true,
      audio: base64Audio,
    };
  } catch (error) {
    console.error("TTS Error:", error);
    return {
      success: false,
      error: "Failed to generate speech. Please try again.",
    };
  }
}
