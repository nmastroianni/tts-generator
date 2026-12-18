// Shared by the client form (app/page.tsx) and the server action
// (app/actions.ts) so the server can validate against the same allowlist.

/** Maximum characters accepted per request. */
export const MAX_TEXT_LENGTH = 5000

export type Voice = {
  value: string
  label: string
  language: string
  /** A short sample clip hosted by Microsoft. Playing it uses no speech quota. */
  sampleUrl?: string
}
export type Language = { value: string; label: string }

/**
 * Safety net only. The page normally shows the live list from Azure
 * (lib/voices.ts). These are used when that list cannot be fetched.
 */
export const fallbackVoices: Voice[] = [
  { value: 'en-US-AriaNeural', label: 'Aria, female', language: 'en-US' },
  { value: 'en-US-AvaNeural', label: 'Ava, female', language: 'en-US' },
  { value: 'en-US-GuyNeural', label: 'Guy, male', language: 'en-US' },
  { value: 'en-US-JennyNeural', label: 'Jenny, female', language: 'en-US' },
  { value: 'en-US-RogerNeural', label: 'Roger, male', language: 'en-US' },
  { value: 'en-GB-SoniaNeural', label: 'Sonia, female', language: 'en-GB' },
  { value: 'en-GB-RyanNeural', label: 'Ryan, male', language: 'en-GB' },
  { value: 'en-GB-LibbyNeural', label: 'Libby, female', language: 'en-GB' },
  { value: 'en-AU-NatashaNeural', label: 'Natasha, female', language: 'en-AU' },
  { value: 'en-AU-WilliamNeural', label: 'William, male', language: 'en-AU' },
  { value: 'es-ES-ElviraNeural', label: 'Elvira, female', language: 'es-ES' },
  { value: 'es-ES-AlvaroNeural', label: 'Alvaro, male', language: 'es-ES' },
  { value: 'es-MX-DaliaNeural', label: 'Dalia, female', language: 'es-MX' },
  { value: 'es-MX-JorgeNeural', label: 'Jorge, male', language: 'es-MX' },
]

export const fallbackLanguages: Language[] = [
  { value: 'en-US', label: 'English, United States' },
  { value: 'en-GB', label: 'English, United Kingdom' },
  { value: 'en-AU', label: 'English, Australia' },
  { value: 'es-ES', label: 'Spanish, Spain' },
  { value: 'es-MX', label: 'Spanish, Mexico' },
]
