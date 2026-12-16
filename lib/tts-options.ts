// Shared by the client form (app/page.tsx) and the server action
// (app/actions.ts) so the server can validate against the same allowlist.

/** Maximum characters accepted per request. */
export const MAX_TEXT_LENGTH = 5000

export const allVoices = [
  { value: 'en-US-AriaNeural', label: 'Aria (Female)', language: 'en-US' },
  { value: 'en-US-AvaNeural', label: 'Ava (Female)', language: 'en-US' },
  { value: 'en-US-GuyNeural', label: 'Guy (Male)', language: 'en-US' },
  { value: 'en-US-JennyNeural', label: 'Jenny (Female)', language: 'en-US' },
  { value: 'en-US-RogerNeural', label: 'Roger (Male)', language: 'en-US' },
  { value: 'en-GB-SoniaNeural', label: 'Sonia (Female)', language: 'en-GB' },
  { value: 'en-GB-RyanNeural', label: 'Ryan (Male)', language: 'en-GB' },
  { value: 'en-GB-LibbyNeural', label: 'Libby (Female)', language: 'en-GB' },
  {
    value: 'en-AU-NatashaNeural',
    label: 'Natasha (Female)',
    language: 'en-AU',
  },
  { value: 'en-AU-WilliamNeural', label: 'William (Male)', language: 'en-AU' },
  { value: 'es-ES-ElviraNeural', label: 'Elvira (Female)', language: 'es-ES' },
  { value: 'es-ES-AlvaroNeural', label: 'Alvaro (Male)', language: 'es-ES' },
  { value: 'es-MX-DaliaNeural', label: 'Dalia (Female)', language: 'es-MX' },
  { value: 'es-MX-JorgeNeural', label: 'Jorge (Male)', language: 'es-MX' },
  { value: 'fr-FR-DeniseNeural', label: 'Denise (Female)', language: 'fr-FR' },
  { value: 'fr-FR-HenriNeural', label: 'Henri (Male)', language: 'fr-FR' },
  { value: 'de-DE-KatjaNeural', label: 'Katja (Female)', language: 'de-DE' },
  { value: 'de-DE-ConradNeural', label: 'Conrad (Male)', language: 'de-DE' },
  { value: 'ja-JP-NanamiNeural', label: 'Nanami (Female)', language: 'ja-JP' },
  { value: 'ja-JP-KeitaNeural', label: 'Keita (Male)', language: 'ja-JP' },
  {
    value: 'zh-CN-XiaoxiaoNeural',
    label: 'Xiaoxiao (Female)',
    language: 'zh-CN',
  },
  { value: 'zh-CN-YunxiNeural', label: 'Yunxi (Male)', language: 'zh-CN' },
  { value: 'it-IT-ElsaNeural', label: 'Elsa (Female)', language: 'it-IT' },
  { value: 'it-IT-DiegoNeural', label: 'Diego (Male)', language: 'it-IT' },
  {
    value: 'pt-BR-FranciscaNeural',
    label: 'Francisca (Female)',
    language: 'pt-BR',
  },
  { value: 'pt-BR-AntonioNeural', label: 'Antonio (Male)', language: 'pt-BR' },
]

export const languages = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'en-AU', label: 'English (Australia)' },
  { value: 'es-ES', label: 'Spanish (Spain)' },
  { value: 'es-MX', label: 'Spanish (Mexico)' },
  { value: 'fr-FR', label: 'French' },
  { value: 'de-DE', label: 'German' },
  { value: 'ja-JP', label: 'Japanese' },
  { value: 'zh-CN', label: 'Chinese (Mandarin)' },
  { value: 'it-IT', label: 'Italian' },
  { value: 'pt-BR', label: 'Portuguese (Brazil)' },
]
