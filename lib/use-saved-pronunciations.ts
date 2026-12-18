'use client'

import { useCallback, useEffect, useState } from 'react'
import * as z from 'zod'
import {
  IPA_MAX,
  RESPELLING_MAX,
  WORD_MAX,
  validatePronunciation,
  validateWord,
  type Pronunciation,
} from '@/lib/pronunciation'

// A personal list of reusable pronunciations, kept in this browser only.
// It can be exported to a JSON file and imported on another computer.

export type SavedPronunciation = {
  word: string
  kind: 'say' | 'ipa'
  value: string
}

const STORAGE_KEY = 'tts-saved-pronunciations'
export const MAX_SAVED = 500

const entrySchema = z
  .object({
    word: z.string().max(WORD_MAX),
    kind: z.enum(['say', 'ipa']),
    value: z.string().max(Math.max(IPA_MAX, RESPELLING_MAX)),
  })
  .refine(
    (e) =>
      !validateWord(e.word) &&
      !validatePronunciation({ kind: e.kind, value: e.value }),
    'Invalid pronunciation entry'
  )

const fileSchema = z.object({
  version: z.literal(1),
  items: z.array(entrySchema).max(MAX_SAVED),
})

const same = (a: SavedPronunciation, b: SavedPronunciation) =>
  a.word.toLowerCase() === b.word.toLowerCase() &&
  a.kind === b.kind &&
  a.value === b.value

function readStored(): SavedPronunciation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = z.array(entrySchema).max(MAX_SAVED).safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

function writeStored(items: SavedPronunciation[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Storage may be unavailable (private mode, full). The list still works for this visit.
  }
}

export function useSavedPronunciations() {
  const [items, setItems] = useState<SavedPronunciation[]>([])

  // Read after mount so the server and first client render match.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists after mount
    setItems(readStored())
  }, [])

  const update = useCallback((next: SavedPronunciation[]) => {
    setItems(next)
    writeStored(next)
  }, [])

  const add = useCallback(
    (word: string, pron: Pronunciation) => {
      const entry: SavedPronunciation = {
        word: word.trim(),
        kind: pron.kind,
        value: pron.value.trim(),
      }
      if (items.some((i) => same(i, entry)) || items.length >= MAX_SAVED) return
      update([...items, entry])
    },
    [items, update]
  )

  const remove = useCallback(
    (index: number) => update(items.filter((_, i) => i !== index)),
    [items, update]
  )

  /** Validates a file's text and merges its entries. Returns a message for the user. */
  const importFromText = useCallback(
    (text: string): { ok: true; added: number } | { ok: false; error: string } => {
      let data: unknown
      try {
        data = JSON.parse(text)
      } catch {
        return { ok: false, error: 'That file is not valid JSON.' }
      }
      const parsed = fileSchema.safeParse(data)
      if (!parsed.success) {
        return {
          ok: false,
          error:
            'That file is not a pronunciation list from this app, or it contains invalid entries. Nothing was imported.',
        }
      }
      const merged = [...items]
      let added = 0
      for (const entry of parsed.data.items) {
        if (merged.length >= MAX_SAVED) break
        if (!merged.some((i) => same(i, entry))) {
          merged.push(entry)
          added++
        }
      }
      update(merged)
      return { ok: true, added }
    },
    [items, update]
  )

  const exportToFile = useCallback(() => {
    const blob = new Blob([JSON.stringify({ version: 1, items }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'tts-pronunciations.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [items])

  return { items, add, remove, importFromText, exportToFile }
}
