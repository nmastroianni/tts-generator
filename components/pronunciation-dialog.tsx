'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Volume2 } from 'lucide-react'
import { previewSpeech } from '@/app/actions'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { base64ToObjectUrl } from '@/lib/audio'
import {
  formatMarker,
  validateIpa,
  validateRespelling,
  type Pronunciation,
} from '@/lib/pronunciation'
import { findPresets } from '@/lib/pronunciation-presets'
import type { Usage } from '@/lib/usage'
import type { SavedPronunciation } from '@/lib/use-saved-pronunciations'

export type DialogRequest = {
  word: string
  /** Text of the sentence before and after the word, used to build the preview. */
  before: string
  after: string
  /** Set when editing a pronunciation fix that is already in the text. */
  existing: Pronunciation | null
}

type Props = {
  request: DialogRequest
  voice: string
  voiceLanguage: string
  saved: SavedPronunciation[]
  onUsage: (usage: Usage) => void
  /** Returns an error message to show in the dialog, or nothing on success. */
  onApply: (pron: Pronunciation, remember: boolean) => string | void
  onRemove: () => void
  onClose: () => void
}

type Choice = '' | 'custom' | `preset:${string}` | `saved:${number}`

export function PronunciationDialog({
  request,
  voice,
  voiceLanguage,
  saved,
  onUsage,
  onApply,
  onRemove,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const uid = useId()
  const [mounted, setMounted] = useState(false)

  const presetWord = voiceLanguage.startsWith('en')
    ? findPresets(request.word)
    : undefined
  const savedForWord = saved
    .map((s, index) => ({ s, index }))
    .filter(({ s }) => s.word.toLowerCase() === request.word.toLowerCase())

  const initial = (() => {
    const ex = request.existing
    if (!ex) return { choice: '' as Choice, respelling: '', ipa: '' }
    const preset = presetWord?.options.find(
      (o) => ex.kind === 'ipa' && o.ipa === ex.value
    )
    if (preset) return { choice: `preset:${preset.id}` as Choice, respelling: '', ipa: '' }
    const sv = savedForWord.find(
      ({ s }) => s.kind === ex.kind && s.value === ex.value
    )
    if (sv) return { choice: `saved:${sv.index}` as Choice, respelling: '', ipa: '' }
    return {
      choice: 'custom' as Choice,
      respelling: ex.kind === 'say' ? ex.value : '',
      ipa: ex.kind === 'ipa' ? ex.value : '',
    }
  })()

  const [choice, setChoice] = useState<Choice>(initial.choice)
  const [respelling, setRespelling] = useState(initial.respelling)
  const [ipa, setIpa] = useState(initial.ipa)
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [previewState, setPreviewState] = useState<'idle' | 'loading' | 'ready'>('idle')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Portal target exists only in the browser.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one render after mount is the intent
  useEffect(() => setMounted(true), [])

  // Open as a modal once mounted. The browser traps focus, closes on Escape,
  // and returns focus to the button that opened it.
  useEffect(() => {
    if (!mounted) return
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [mounted])

  // Release the preview audio when it is replaced or the dialog goes away.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const close = () => dialogRef.current?.close()

  /** The pronunciation currently chosen, or a message saying what is missing. */
  function chosen(): Pronunciation | string {
    if (!choice) return 'Choose a pronunciation first.'
    if (choice.startsWith('preset:')) {
      const opt = presetWord?.options.find((o) => `preset:${o.id}` === choice)
      return opt ? { kind: 'ipa', value: opt.ipa } : 'Choose a pronunciation first.'
    }
    if (choice.startsWith('saved:')) {
      const item = saved[Number(choice.slice(6))]
      return item ? { kind: item.kind, value: item.value } : 'Choose a pronunciation first.'
    }
    if (ipa.trim()) {
      const problem = validateIpa(ipa)
      return problem ?? { kind: 'ipa', value: ipa.trim().normalize('NFC') }
    }
    const problem = validateRespelling(respelling)
    return problem ?? { kind: 'say', value: respelling.trim() }
  }

  async function handlePreview() {
    const pron = chosen()
    if (typeof pron === 'string') {
      setError(pron)
      return
    }
    setError('')
    setPreviewState('loading')
    try {
      const result = await previewSpeech(
        `${request.before}${formatMarker(request.word, pron)}${request.after}`,
        voice
      )
      if (!result.success) {
        setPreviewState('idle')
        setError(result.error)
        return
      }
      if (result.usage) onUsage(result.usage)
      setPreviewUrl(base64ToObjectUrl(result.audio))
      setPreviewState('ready')
    } catch {
      setPreviewState('idle')
      setError('The preview could not be generated. Please try again.')
    }
  }

  function handleApply() {
    const pron = chosen()
    if (typeof pron === 'string') {
      setError(pron)
      return
    }
    const problem = onApply(pron, remember)
    if (problem) {
      setError(problem)
      return
    }
    close()
  }

  if (!mounted) return null

  const titleId = `${uid}-title`
  const customHintId = `${uid}-custom-hint`
  const ipaHintId = `${uid}-ipa-hint`

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[90vh] w-[min(92vw,40rem)] overflow-y-auto rounded-2xl bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/50"
    >
      <h2 id={titleId} className="text-xl font-bold">
        Adjust pronunciation
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Word: <strong className="text-gray-900">{request.word}</strong>
      </p>
      {(request.before || request.after) && (
        <p className="mt-1 text-sm text-muted-foreground">
          In context: {request.before}
          <strong className="text-gray-900">{request.word}</strong>
          {request.after}
        </p>
      )}

      <fieldset className="mt-4 space-y-2">
        <legend className="mb-1 text-sm font-medium">Choose a pronunciation</legend>

        {presetWord &&
          presetWord.options.map((o) => (
            <label key={o.id} className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="radio"
                name={`${uid}-choice`}
                value={`preset:${o.id}`}
                checked={choice === `preset:${o.id}`}
                onChange={() => setChoice(`preset:${o.id}`)}
                className="mt-1"
              />
              <span>
                <span className="font-medium">{o.respelling}</span>, {o.meaning}
                <span className="block text-muted-foreground">Example: {o.example}</span>
              </span>
            </label>
          ))}

        {savedForWord.map(({ s, index }) => (
          <label key={index} className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="radio"
              name={`${uid}-choice`}
              value={`saved:${index}`}
              checked={choice === `saved:${index}`}
              onChange={() => setChoice(`saved:${index}`)}
              className="mt-1"
            />
            <span>
              <span className="font-medium">Saved:</span>{' '}
              {s.kind === 'ipa' ? `IPA ${s.value}` : `sounds like ${s.value}`}
            </span>
          </label>
        ))}

        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="radio"
            name={`${uid}-choice`}
            value="custom"
            checked={choice === 'custom'}
            onChange={() => setChoice('custom')}
            className="mt-1"
          />
          <span className="font-medium">Custom</span>
        </label>
      </fieldset>

      {!presetWord && voiceLanguage.startsWith('en') && (
        <p className="mt-2 text-sm text-muted-foreground">
          There are no ready-made choices for this word. Use Custom.
        </p>
      )}
      {!voiceLanguage.startsWith('en') && (
        <p className="mt-2 text-sm text-muted-foreground">
          Ready-made choices are written for English voices. Use Custom for this voice.
        </p>
      )}

      <div className="mt-3 space-y-3 pl-6">
        <div className="space-y-1">
          <label htmlFor={`${uid}-say`} className="text-sm font-medium">
            Sounds like
          </label>
          <Input
            id={`${uid}-say`}
            value={respelling}
            onChange={(e) => {
              setRespelling(e.target.value)
              setChoice('custom')
            }}
            aria-describedby={customHintId}
            autoComplete="off"
            spellCheck={false}
          />
          <p id={customHintId} className="text-sm text-muted-foreground">
            Write the word the way it sounds, with hyphens between syllables. Example:
            kun-tent. Results vary, so use Preview to check.
          </p>
        </div>

        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Advanced: IPA</summary>
          <div className="mt-2 space-y-1">
            <label htmlFor={`${uid}-ipa`} className="text-sm font-medium">
              IPA (International Phonetic Alphabet)
            </label>
            <Input
              id={`${uid}-ipa`}
              value={ipa}
              onChange={(e) => {
                setIpa(e.target.value)
                setChoice('custom')
              }}
              aria-describedby={ipaHintId}
              autoComplete="off"
              spellCheck={false}
            />
            <p id={ipaHintId} className="text-sm text-muted-foreground">
              No spaces. Put a period between syllables and ˈ before the stressed one.
              Example: kənˈtɛnt. If IPA is filled in, it is used instead of Sounds like.
            </p>
          </div>
        </details>
      </div>

      <div className="mt-4">
        <Button
          type="button"
          variant="outline"
          className="border-input"
          onClick={handlePreview}
          disabled={previewState === 'loading'}
        >
          {previewState === 'loading' ? (
            <>
              <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
              Generating preview...
            </>
          ) : (
            <>
              <Volume2 aria-hidden="true" className="mr-2 h-4 w-4" />
              Preview
            </>
          )}
        </Button>
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          {previewState === 'loading' && 'Generating preview. Please wait.'}
          {previewState === 'ready' && 'Preview ready. Use the player to listen.'}
        </p>
        {previewUrl && previewState === 'ready' && (
          // No autoplay: the user starts playback.
          <audio
            controls
            src={previewUrl}
            aria-label="Pronunciation preview"
            className="mt-2 w-full"
          />
        )}
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        Remember this pronunciation for next time
      </label>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {request.existing && (
          <Button
            type="button"
            variant="outline"
            className="border-input mr-auto"
            onClick={() => {
              onRemove()
              close()
            }}
          >
            Remove fix
          </Button>
        )}
        <Button type="button" variant="outline" className="border-input" onClick={close}>
          Cancel
        </Button>
        <Button type="button" onClick={handleApply}>
          Apply
        </Button>
      </div>
    </dialog>,
    document.body
  )
}
