'use server'

import { EdgeTTS } from '@andresaya/edge-tts'

export async function generateSpeech(text: string, voice: string) {
  try {
    const tts = new EdgeTTS()

    // Synthesize speech with the specified voice
    await tts.synthesize(text, voice)

    // Get the audio data as base64
    const base64Audio = await tts.toBase64()

    return {
      success: true,
      audio: base64Audio,
    }
  } catch (error) {
    console.error('TTS Error:', error)
    return {
      success: false,
      error: 'Failed to generate speech. Please try again.',
    }
  }
}
