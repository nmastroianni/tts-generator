'use client'

import { useId, useRef, useState, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import {
  PronunciationDialog,
  type DialogRequest,
} from '@/components/pronunciation-dialog'
import {
  formatMarker,
  parseMarkers,
  sentenceAround,
  validateWord,
  type Pronunciation,
} from '@/lib/pronunciation'
import type { Usage } from '@/lib/usage'
import { useSavedPronunciations } from '@/lib/use-saved-pronunciations'

type Props = {
  textareaRef: RefObject<HTMLTextAreaElement | null>
  text: string
  /** Replaces the whole text, then the caller restores focus and the caret. */
  setText: (value: string) => void
  voice: string
  voiceLanguage: string
  maxLength: number
  /** Announces a message through the page's polite status region. */
  announce: (message: string) => void
  /** Called with the new usage estimate after a preview. */
  onUsage: (usage: Usage) => void
}

type Active = DialogRequest & { start: number; end: number }

const describe = (p: Pronunciation) =>
  p.kind === 'ipa' ? `IPA ${p.value}` : `sounds like ${p.value}`

export function PronunciationTools({
  textareaRef,
  text,
  setText,
  voice,
  voiceLanguage,
  maxLength,
  announce,
  onUsage,
}: Props) {
  const uid = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const [active, setActive] = useState<Active | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const saved = useSavedPronunciations()
  const markers = parseMarkers(text)

  function replaceRange(start: number, end: number, insert: string) {
    const next = text.slice(0, start) + insert + text.slice(end)
    setText(next)
    // Put the caret after the change once React has updated the textarea.
    requestAnimationFrame(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      const caret = start + insert.length
      el.setSelectionRange(caret, caret)
    })
  }

  function open(start: number, end: number, word: string, existing: Pronunciation | null) {
    const { from, to } = sentenceAround(text, start, end)
    setActive({
      word,
      before: text.slice(from, start),
      after: text.slice(end, to),
      existing,
      start,
      end,
    })
  }

  function openFromSelection() {
    const el = textareaRef.current
    if (!el) return
    const selStart = el.selectionStart
    const selEnd = el.selectionEnd

    // A selection (or the caret) touching a fix means "edit that fix".
    const hit = markers.find((m) =>
      selStart === selEnd
        ? selStart > m.start && selStart < m.end
        : selStart < m.end && selEnd > m.start
    )
    if (hit) {
      open(hit.start, hit.end, hit.word, hit.pron)
      return
    }

    const raw = text.slice(selStart, selEnd)
    const lead = raw.length - raw.trimStart().length
    const word = raw.trim()
    if (!word) {
      announce('Select the word you want to adjust in the text box first.')
      return
    }
    const problem = validateWord(word)
    if (problem) {
      announce(problem)
      return
    }
    const start = selStart + lead
    open(start, start + word.length, word, null)
  }

  function apply(pron: Pronunciation, remember: boolean): string | void {
    if (!active) return
    const marker = formatMarker(active.word, pron)
    const next = text.length - (active.end - active.start) + marker.length
    if (next > maxLength) {
      return `Applying this fix would put the text over the ${maxLength.toLocaleString('en-US')} character limit. Fixes count toward the limit.`
    }
    replaceRange(active.start, active.end, marker)
    if (remember) saved.add(active.word, pron)
    announce(`Pronunciation fix applied to ${active.word}.`)
  }

  function removeFix(start: number, end: number, word: string) {
    replaceRange(start, end, word)
    announce(`Pronunciation fix removed from ${word}.`)
  }

  async function handleImport(file: File | undefined) {
    if (!file) return
    if (file.size > 200_000) {
      setImportMessage('That file is too large to be a pronunciation list.')
      return
    }
    const result = saved.importFromText(await file.text())
    setImportMessage(
      result.ok
        ? `Imported ${result.added} pronunciation${result.added === 1 ? '' : 's'}.`
        : result.error
    )
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="space-y-4">
      <div>
        <Button
          type="button"
          variant="outline"
          className="border-input"
          onClick={openFromSelection}
        >
          Adjust pronunciation…
        </Button>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a word in the text box, then choose this button to change how it is
          spoken.
        </p>
      </div>

      {markers.length > 0 && (
        <section aria-labelledby={`${uid}-fixes`} className="rounded-lg border p-3">
          <h2 id={`${uid}-fixes`} className="text-base font-semibold text-gray-800">
            Pronunciation fixes in this script
          </h2>
          <ul className="mt-2 space-y-2">
            {markers.map((m) => (
              <li
                key={m.start}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <span>
                  <strong>{m.word}</strong>, {describe(m.pron)}
                </span>
                <span className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-input"
                    aria-label={`Edit fix for ${m.word}`}
                    onClick={() => open(m.start, m.end, m.word, m.pron)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-input"
                    aria-label={`Remove fix for ${m.word}`}
                    onClick={() => removeFix(m.start, m.end, m.word)}
                  >
                    Remove
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          My saved pronunciations ({saved.items.length})
        </summary>
        <p className="mt-2 text-muted-foreground">
          Saved in this browser only. They are offered in the dialog the next time you
          adjust the same word. Export the list to move it to another computer.
        </p>
        {saved.items.length > 0 && (
          <ul className="mt-2 space-y-2">
            {saved.items.map((s, i) => (
              <li
                key={`${s.word}-${s.kind}-${s.value}`}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  <strong>{s.word}</strong>, {describe(s)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-input"
                  aria-label={`Delete saved pronunciation for ${s.word}`}
                  onClick={() => saved.remove(i)}
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-input"
            onClick={saved.exportToFile}
            disabled={saved.items.length === 0}
          >
            Export to file
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-input"
            onClick={() => fileRef.current?.click()}
          >
            Import from file
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-label="Pronunciation list file"
            onChange={(e) => handleImport(e.target.files?.[0])}
          />
        </div>
        <p role="status" className="mt-2">
          {importMessage}
        </p>
      </details>

      {active && (
        <PronunciationDialog
          request={active}
          voice={voice}
          voiceLanguage={voiceLanguage}
          saved={saved.items}
          onUsage={onUsage}
          onApply={apply}
          onRemove={() => removeFix(active.start, active.end, active.word)}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  )
}
