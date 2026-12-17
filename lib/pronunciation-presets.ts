// Common US English words whose pronunciation depends on meaning.
//
// `ipa` is what gets sent to the speech service. Azure needs every syllable
// marked when one is stressed, and syllables are separated by a period.
// `respelling` is only the human-readable hint shown in the dialog.
//
// These are starting points: confirm each by ear with the Preview button, and
// run `bun scripts/check-presets.ts` to make sure Azure accepts every entry.
// Correct any entry here. It is plain data.

export type PresetOption = {
  id: string
  /** Short name of the meaning, shown as the radio label. */
  meaning: string
  /** Readable stress hint, e.g. "CON-tent". */
  respelling: string
  ipa: string
  example: string
}

export type PresetWord = { word: string; options: PresetOption[] }

export const presets: PresetWord[] = [
  {
    word: 'content',
    options: [
      { id: 'content-noun', meaning: 'noun: what is inside', respelling: 'CON-tent', ipa: 'ˈkɑːn.tɛnt', example: 'The course content is ready.' },
      { id: 'content-adj', meaning: 'adjective: satisfied', respelling: 'con-TENT', ipa: 'kənˈtɛnt', example: 'She was content with the result.' },
    ],
  },
  {
    word: 'read',
    options: [
      { id: 'read-present', meaning: 'present: to read', respelling: 'reed', ipa: 'riːd', example: 'Please read the instructions.' },
      { id: 'read-past', meaning: 'past: already read', respelling: 'red', ipa: 'rɛd', example: 'I read the report yesterday.' },
    ],
  },
  {
    word: 'lead',
    options: [
      { id: 'lead-guide', meaning: 'verb: to guide', respelling: 'leed', ipa: 'liːd', example: 'You will lead the discussion.' },
      { id: 'lead-metal', meaning: 'noun: the metal', respelling: 'led', ipa: 'lɛd', example: 'Old pipes may contain lead.' },
    ],
  },
  {
    word: 'live',
    options: [
      { id: 'live-verb', meaning: 'verb: to be alive or reside', respelling: 'liv', ipa: 'lɪv', example: 'Learners live in many time zones.' },
      { id: 'live-adj', meaning: 'adjective: happening now', respelling: 'lyve', ipa: 'laɪv', example: 'Join the live session.' },
    ],
  },
  {
    word: 'record',
    options: [
      { id: 'record-noun', meaning: 'noun: a stored account', respelling: 'REC-ord', ipa: 'ˈrɛ.kɚd', example: 'Keep a record of your scores.' },
      { id: 'record-verb', meaning: 'verb: to capture', respelling: 'ri-CORD', ipa: 'rɪˈkɔːrd', example: 'You can record the session.' },
    ],
  },
  {
    word: 'wind',
    options: [
      { id: 'wind-air', meaning: 'noun: moving air', respelling: 'wind', ipa: 'wɪnd', example: 'The wind was strong.' },
      { id: 'wind-turn', meaning: 'verb: to turn or coil', respelling: 'wynd', ipa: 'waɪnd', example: 'Wind the cable around the spool.' },
    ],
  },
  {
    word: 'object',
    options: [
      { id: 'object-noun', meaning: 'noun: a thing', respelling: 'OB-ject', ipa: 'ˈɑːb.dʒɛkt', example: 'Select an object on the slide.' },
      { id: 'object-verb', meaning: 'verb: to disagree', respelling: 'ob-JECT', ipa: 'əbˈdʒɛkt', example: 'Some learners may object.' },
    ],
  },
  {
    word: 'present',
    options: [
      { id: 'present-noun', meaning: 'noun or adjective: a gift, or here now', respelling: 'PREZ-ent', ipa: 'ˈprɛ.zənt', example: 'All members were present.' },
      { id: 'present-verb', meaning: 'verb: to show', respelling: 'pre-ZENT', ipa: 'prɪˈzɛnt', example: 'You will present your findings.' },
    ],
  },
  {
    word: 'project',
    options: [
      { id: 'project-noun', meaning: 'noun: a planned piece of work', respelling: 'PROJ-ect', ipa: 'ˈprɑː.dʒɛkt', example: 'Your project is due Friday.' },
      { id: 'project-verb', meaning: 'verb: to forecast or display', respelling: 'pro-JECT', ipa: 'prəˈdʒɛkt', example: 'We project growth next year.' },
    ],
  },
  {
    word: 'minute',
    options: [
      { id: 'minute-time', meaning: 'noun: 60 seconds', respelling: 'MIN-it', ipa: 'ˈmɪ.nɪt', example: 'Wait one minute.' },
      { id: 'minute-tiny', meaning: 'adjective: very small', respelling: 'my-NOOT', ipa: 'maɪˈnuːt', example: 'A minute difference in color.' },
    ],
  },
  {
    word: 'desert',
    options: [
      { id: 'desert-land', meaning: 'noun: dry land', respelling: 'DEZ-ert', ipa: 'ˈdɛ.zɚt', example: 'The desert is hot.' },
      { id: 'desert-leave', meaning: 'verb: to abandon', respelling: 'di-ZERT', ipa: 'dɪˈzɝːt', example: 'Do not desert your team.' },
    ],
  },
  {
    word: 'tear',
    options: [
      { id: 'tear-rip', meaning: 'verb: to rip', respelling: 'tair', ipa: 'tɛr', example: 'Do not tear the page.' },
      { id: 'tear-cry', meaning: 'noun: a drop from the eye', respelling: 'teer', ipa: 'tɪr', example: 'A tear ran down her cheek.' },
    ],
  },
  {
    word: 'bass',
    options: [
      { id: 'bass-fish', meaning: 'noun: the fish', respelling: 'bass', ipa: 'bæs', example: 'We caught a bass.' },
      { id: 'bass-music', meaning: 'noun: low sound', respelling: 'base', ipa: 'beɪs', example: 'Turn down the bass.' },
    ],
  },
  {
    word: 'close',
    options: [
      { id: 'close-shut', meaning: 'verb: to shut', respelling: 'cloze', ipa: 'kloʊz', example: 'Close the window.' },
      { id: 'close-near', meaning: 'adjective: near', respelling: 'close (s)', ipa: 'kloʊs', example: 'We are close to finishing.' },
    ],
  },
  {
    word: 'use',
    options: [
      { id: 'use-noun', meaning: 'noun: how something is used', respelling: 'yooss', ipa: 'juːs', example: 'The use of color matters.' },
      { id: 'use-verb', meaning: 'verb: to employ', respelling: 'yooz', ipa: 'juːz', example: 'Use the template.' },
    ],
  },
]

/** Finds presets for a selected word. Ignores case and surrounding punctuation. */
export function findPresets(selection: string): PresetWord | undefined {
  const cleaned = selection
    .trim()
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    .toLowerCase()
  return presets.find((p) => p.word === cleaned)
}
