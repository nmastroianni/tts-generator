import { connection } from 'next/server'
import { TextToSpeechForm } from '@/components/tts-form'
import { getVoices } from '@/lib/voices'
import { getUsage } from '@/lib/usage'

export default async function Page() {
  // The voice list comes from the speech service, so render per request
  // instead of freezing whatever was available at build time.
  await connection()
  const [{ voices, languages, source }, usage] = await Promise.all([
    getVoices(),
    getUsage(),
  ])
  return (
    <TextToSpeechForm
      voices={voices}
      languages={languages}
      voiceSource={source}
      initialUsage={usage}
    />
  )
}
