// Pronunciation markers, shared by the browser (dialog, list) and the server
// (SSML building). No server-only or browser-only code in this file.
//
// A marker is plain text inside the script:
//   [[content|say: kun-tent]]        respelling ("sounds like")
//   [[content|ipa: kənˈtɛnt]]        International Phonetic Alphabet
// The dialog writes markers, but they are readable and editable by hand.

export const WORD_MAX = 60
export const RESPELLING_MAX = 60
export const IPA_MAX = 80
/** Longest piece of text sent for a quick preview. */
export const SNIPPET_MAX = 300
/** Most markers honoured in one script (keeps the SSML request small). */
export const MAX_MARKERS = 200

export type Pronunciation = { kind: 'say' | 'ipa'; value: string }

export type TextSegment = { type: 'text'; text: string }
export type MarkerSegment = {
  type: 'marker'
  word: string
  pron: Pronunciation
  start: number
  end: number
  raw: string
}
export type Segment = TextSegment | MarkerSegment

// [[word|say: value]]  or  [[word|ipa: value]]
// Word and value cannot contain brackets, a pipe, or line breaks.
const MARKER_PATTERN = '\\[\\[([^\\[\\]|\\r\\n]{1,60})\\|(say|ipa):[ ]?([^\\[\\]|\\r\\n]{1,80})\\]\\]'

// Letters (any script), marks, and the characters people use in respellings.
const RESPELLING_RE = /^[\p{L}\p{M}' .,\-]+$/u
// Basic Latin letters, Latin/IPA extensions, modifier letters (stress and
// length marks), combining marks (tie bar), Greek letters, phonetic
// extensions, and "." for syllable breaks. No whitespace.
const IPA_RE =
  /^[A-Za-zÀ-ɏɐ-˿̀-ͯͰ-Ͽᴀ-ᶿ.]+$/

export function validateWord(word: string): string | null {
  const w = word.trim()
  if (w.length === 0) return 'Choose a word first.'
  if (w.length > WORD_MAX) return `Keep the word or phrase under ${WORD_MAX} characters.`
  if (/[[\]|\r\n]/.test(w)) return 'The word cannot contain [ ] | or line breaks.'
  return null
}

export function validateRespelling(value: string): string | null {
  const v = value.trim()
  if (v.length === 0) return 'Type how the word sounds, for example kun-tent.'
  if (v.length > RESPELLING_MAX) return `Keep it under ${RESPELLING_MAX} characters.`
  if (!RESPELLING_RE.test(v)) {
    return 'Use letters, hyphens, apostrophes, spaces, commas or periods only.'
  }
  return null
}

export function validateIpa(value: string): string | null {
  const v = value.trim().normalize('NFC')
  if (v.length === 0) return 'Enter IPA symbols, for example kənˈtɛnt.'
  if (v.length > IPA_MAX) return `Keep the IPA under ${IPA_MAX} characters.`
  if (/\s/.test(v)) return 'IPA cannot contain spaces. Use a period (.) between syllables.'
  if (!IPA_RE.test(v)) return 'That contains characters that are not IPA symbols.'
  return null
}

export function validatePronunciation(p: Pronunciation): string | null {
  return p.kind === 'say' ? validateRespelling(p.value) : validateIpa(p.value)
}

export function formatMarker(word: string, pron: Pronunciation): string {
  const value = pron.kind === 'ipa' ? pron.value.trim().normalize('NFC') : pron.value.trim()
  return `[[${word.trim()}|${pron.kind}: ${value}]]`
}

/** Valid markers in the text, with positions. Invalid-looking ones are ignored. */
export function parseMarkers(text: string): MarkerSegment[] {
  const found: MarkerSegment[] = []
  const re = new RegExp(MARKER_PATTERN, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    const word = m[1].trim()
    const pron: Pronunciation = {
      kind: m[2] as 'say' | 'ipa',
      value: m[3].trim(),
    }
    if (validateWord(word) || validatePronunciation(pron)) continue
    found.push({
      type: 'marker',
      word,
      pron: { kind: pron.kind, value: pron.kind === 'ipa' ? pron.value.normalize('NFC') : pron.value },
      start: m.index,
      end: m.index + m[0].length,
      raw: m[0],
    })
  }
  return found
}

/** Splits text into plain runs and valid markers. Malformed markers stay as text. */
export function splitIntoSegments(text: string): Segment[] {
  const segments: Segment[] = []
  let cursor = 0
  for (const marker of parseMarkers(text)) {
    if (marker.start > cursor) {
      segments.push({ type: 'text', text: text.slice(cursor, marker.start) })
    }
    segments.push(marker)
    cursor = marker.end
  }
  if (cursor < text.length) segments.push({ type: 'text', text: text.slice(cursor) })
  return segments
}

/** The words as they should be read, with markers replaced by their word. */
export function plainText(text: string): string {
  return splitIntoSegments(text)
    .map((s) => (s.type === 'text' ? s.text : s.word))
    .join('')
}

/**
 * The sentence around [start, end), for a quick preview, limited to `max`
 * characters. The result never cuts a marker in half.
 */
export function sentenceAround(
  text: string,
  start: number,
  end: number,
  max = SNIPPET_MAX
): { snippet: string; from: number; to: number } {
  const before = text.slice(0, start)
  const boundary = Math.max(
    before.lastIndexOf('. '),
    before.lastIndexOf('! '),
    before.lastIndexOf('? '),
    before.lastIndexOf('\n')
  )
  let from = boundary === -1 ? 0 : boundary + (before[boundary] === '\n' ? 1 : 2)

  const after = text.slice(end)
  const next = after.search(/[.!?](\s|$)|\n/)
  let to = next === -1 ? text.length : end + next + (after[next] === '\n' ? 0 : 1)

  // Too long: keep a window around the word, trimmed to whole words.
  if (to - from > max) {
    const room = Math.max(0, max - (end - start))
    from = Math.max(from, start - Math.floor(room / 2))
    to = Math.min(to, from + max)
    if (from > 0) {
      const sp = text.indexOf(' ', from)
      if (sp !== -1 && sp < start) from = sp + 1
    }
    if (to < text.length) {
      const sp = text.lastIndexOf(' ', to)
      if (sp > end) to = sp
    }
  }

  // Never cut a marker: move an edge that falls inside one to outside it.
  for (const m of parseMarkers(text)) {
    if (from > m.start && from < m.end) from = m.end
    if (to > m.start && to < m.end) to = m.start
  }
  from = Math.min(from, start)
  to = Math.max(to, end)
  return { snippet: text.slice(from, to), from, to }
}
