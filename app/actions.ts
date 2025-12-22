"use server";

import { EdgeTTS } from "@andresaya/edge-tts";

export async function generateSpeech(text: string, voice: string) {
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
