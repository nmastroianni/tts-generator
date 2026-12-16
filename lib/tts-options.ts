// Shared by the client form (app/page.tsx) and the server action
// (app/actions.ts) so the server can validate against the same allowlist.

/** Maximum characters accepted per request. */
export const MAX_TEXT_LENGTH = 5000

export const allVoices = [
  { value: 'en-US-AriaNeural', label: 'Aria, female', language: 'en-US' },
  { value: 'en-US-AvaNeural', label: 'Ava, female', language: 'en-US' },
  { value: 'en-US-GuyNeural', label: 'Guy, male', language: 'en-US' },
  { value: 'en-US-JennyNeural', label: 'Jenny, female', language: 'en-US' },
  { value: 'en-US-RogerNeural', label: 'Roger, male', language: 'en-US' },
  { value: 'en-GB-SoniaNeural', label: 'Sonia, female', language: 'en-GB' },
  { value: 'en-GB-RyanNeural', label: 'Ryan, male', language: 'en-GB' },
  { value: 'en-GB-LibbyNeural', label: 'Libby, female', language: 'en-GB' },
  {
    value: 'en-AU-NatashaNeural',
    label: 'Natasha, female',
    language: 'en-AU',
  },
  { value: 'en-AU-WilliamNeural', label: 'William, male', language: 'en-AU' },
  { value: 'es-ES-ElviraNeural', label: 'Elvira, female', language: 'es-ES' },
  { value: 'es-ES-AlvaroNeural', label: 'Alvaro, male', language: 'es-ES' },
  { value: 'es-MX-DaliaNeural', label: 'Dalia, female', language: 'es-MX' },
  { value: 'es-MX-JorgeNeural', label: 'Jorge, male', language: 'es-MX' },
  { value: 'fr-FR-DeniseNeural', label: 'Denise, female', language: 'fr-FR' },
  { value: 'fr-FR-HenriNeural', label: 'Henri, male', language: 'fr-FR' },
  { value: 'de-DE-KatjaNeural', label: 'Katja, female', language: 'de-DE' },
  { value: 'de-DE-ConradNeural', label: 'Conrad, male', language: 'de-DE' },
  { value: 'ja-JP-NanamiNeural', label: 'Nanami, female', language: 'ja-JP' },
  { value: 'ja-JP-KeitaNeural', label: 'Keita, male', language: 'ja-JP' },
  {
    value: 'zh-CN-XiaoxiaoNeural',
    label: 'Xiaoxiao, female',
    language: 'zh-CN',
  },
  { value: 'zh-CN-YunxiNeural', label: 'Yunxi, male', language: 'zh-CN' },
  { value: 'it-IT-ElsaNeural', label: 'Elsa, female', language: 'it-IT' },
  { value: 'it-IT-DiegoNeural', label: 'Diego, male', language: 'it-IT' },
  {
    value: 'pt-BR-FranciscaNeural',
    label: 'Francisca, female',
    language: 'pt-BR',
  },
  { value: 'pt-BR-AntonioNeural', label: 'Antonio, male', language: 'pt-BR' },
]

export const languages = [
  { value: 'en-US', label: 'English, United States' },
  { value: 'en-GB', label: 'English, United Kingdom' },
  { value: 'en-AU', label: 'English, Australia' },
  { value: 'es-ES', label: 'Spanish, Spain' },
  { value: 'es-MX', label: 'Spanish, Mexico' },
  { value: 'fr-FR', label: 'French' },
  { value: 'de-DE', label: 'German' },
  { value: 'ja-JP', label: 'Japanese' },
  { value: 'zh-CN', label: 'Chinese, Mandarin' },
  { value: 'it-IT', label: 'Italian' },
  { value: 'pt-BR', label: 'Portuguese, Brazil' },
]
