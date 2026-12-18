import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { TextToSpeechForm } from '@/components/tts-form'
import { getVoices } from '@/lib/voices'
import { getUsage } from '@/lib/usage'

export default async function Page() {
  // The voice list comes from the speech service, so render per request
  // instead of freezing whatever was available at build time.
  await connection()
  const [{ voices, languages, source }, usage, cookieStore] = await Promise.all([
    getVoices(),
    getUsage(),
    cookies(),
  ])
  return (
    <TextToSpeechForm
      voices={voices}
      languages={languages}
      voiceSource={source}
      initialUsage={usage}
      // Validated against the voice list in the form before use.
      saved={{
        language: cookieStore.get('tts-language')?.value,
        voice: cookieStore.get('tts-voice')?.value,
      }}
    />
  )
}
