'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import Cookies from 'js-cookie'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { generateSpeech } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { VoiceSampleButton } from '@/components/voice-sample-button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { NativeSelect } from '@/components/ui/native-select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Download, ExternalLink, Loader2 } from 'lucide-react'
import { MAX_TEXT_LENGTH, type Language, type Voice } from '@/lib/tts-options'
import { PronunciationTools } from '@/components/pronunciation-tools'
import { UsageMeter, usageBand } from '@/components/usage-meter'
import type { Usage } from '@/lib/usage'

const formSchema = z.object({
  text: z
    .string()
    .min(1, 'Please enter some text')
    .max(
      MAX_TEXT_LENGTH,
      `Text must be ${MAX_TEXT_LENGTH.toLocaleString('en-US')} characters or fewer`
    ),
  language: z.string().min(1, 'Please select a language'),
  voice: z.string().min(1, 'Please select a voice'),
})

type FormValues = z.infer<typeof formSchema>

function getInitialFormValues(
  languages: Language[],
  allVoices: Voice[]
) {
  // This function will run on the client when useForm initializes
  try {
    const savedLanguage = Cookies.get('tts-language')
    const savedVoice = Cookies.get('tts-voice')

    const isValidLanguage = languages.some((l) => l.value === savedLanguage)
    const isValidVoice = allVoices.some((v) => v.value === savedVoice)

    if (isValidLanguage && isValidVoice && savedLanguage && savedVoice) {
      // Return values from cookies
      return {
        text: '',
        language: savedLanguage,
        voice: savedVoice,
      }
    }
  } catch (e) {
    console.log(e)
    // This might happen on the server, just fall through to defaults
  }

  // Fallback defaults if cookies are invalid or not found
  const firstLanguage = languages[0]?.value ?? 'en-US'
  const firstVoice =
    allVoices.find((v) => v.language === firstLanguage)?.value ?? ''
  return {
    text: '',
    language: firstLanguage,
    voice: firstVoice,
  }
}

type Props = {
  voices: Voice[]
  languages: Language[]
  /** "fallback" means the live list could not be loaded. */
  voiceSource: 'live' | 'fallback'
  initialUsage: Usage
}

export function TextToSpeechForm({
  voices: allVoices,
  languages,
  voiceSource,
  initialUsage,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  // Generated audio held in memory for preview. `key` records which text and
  // voice produced it, so a stale preview is never shown after they change.
  const [audio, setAudio] = useState<{
    url: string
    filename: string
    key: string
  } | null>(null)

  const [usage, setUsage] = useState<Usage>(initialUsage)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getInitialFormValues(languages, allVoices),
  })

  const { setValue } = form

  useEffect(() => {
    const savedLanguage = Cookies.get('tts-language')
    const savedVoice = Cookies.get('tts-voice')

    const isValidLanguage = languages.some((l) => l.value === savedLanguage)
    const isValidVoice = allVoices.some((v) => v.value === savedVoice)

    // ✨ We just need to add the variables to the 'if' check ✨
    // This tells TypeScript they are not undefined inside this block.
    if (isValidLanguage && isValidVoice && savedLanguage && savedVoice) {
      setValue('language', savedLanguage, { shouldDirty: false })
      setValue('voice', savedVoice, { shouldDirty: false })
    }
  }, [setValue, languages, allVoices])

  const selectedLanguage = form.watch('language')

  const currentKey = `${form.watch('voice')}\u0000${form.watch('text')}`
  const preview = audio && audio.key === currentKey ? audio : null

  // Release the in-memory audio when it is replaced or the page unmounts.
  useEffect(() => {
    if (!audio) return
    const url = audio.url
    return () => URL.revokeObjectURL(url)
  }, [audio])

  // Announce only when the text crosses a threshold, never per keystroke.
  const textLength = (form.watch('text') ?? '').length
  const lengthBand =
    textLength > MAX_TEXT_LENGTH
      ? 'over'
      : textLength >= MAX_TEXT_LENGTH * 0.9
        ? 'near'
        : 'ok'

  useEffect(() => {
    if (lengthBand === 'over') {
      setStatus(
        `Text is over the ${MAX_TEXT_LENGTH.toLocaleString('en-US')} character limit. Shorten it to continue.`
      )
    } else if (lengthBand === 'near') {
      setStatus(
        `You are close to the ${MAX_TEXT_LENGTH.toLocaleString('en-US')} character limit.`
      )
    }
  }, [lengthBand])

  // Announce only when the usage estimate crosses a threshold, not per request.
  const usageBandNow = usageBand(usage)
  const previousUsageBand = useRef(usageBand(initialUsage))
  useEffect(() => {
    if (usageBandNow === previousUsageBand.current) return
    previousUsageBand.current = usageBandNow
    if (usageBandNow === 'near') {
      setStatus('You are close to the free monthly usage allowance.')
    } else if (usageBandNow === 'over') {
      setStatus('The usage estimate is over the free monthly allowance.')
    }
  }, [usageBandNow])

  const availableVoices = useMemo(() => {
    return allVoices.filter((voice) => voice.language === selectedLanguage)
  }, [selectedLanguage, allVoices])
  const selectedVoiceValue = form.watch('voice')
  const selectedVoice = allVoices.find((v) => v.value === selectedVoiceValue)

  // Reset voice when language changes if current voice is not available

  const onSubmit = async (values: FormValues) => {
    setError('')
    setStatus('Generating speech. Please wait.')
    setLoading(true)

    try {
      const result = await generateSpeech(values.text, values.voice)
      if (result.success && result.usage) setUsage(result.usage)

      if (!result.success) {
        setStatus('')
        setError(result.error || 'Failed to generate speech')
        return
      }

      Cookies.set('tts-language', values.language, { expires: 365 })
      Cookies.set('tts-voice', values.voice, { expires: 365 })

      // Convert base64 to a blob for in-page preview. Nothing is downloaded
      // until the user chooses "Download MP3".
      const binaryString = atob(result.audio!)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: 'audio/mpeg' })

      setAudio({
        url: URL.createObjectURL(blob),
        filename: `speech-${Date.now()}.mp3`,
        key: `${values.voice}\u0000${values.text}`,
      })
      setStatus(
        'Speech generated. Use the preview player to listen, then choose Download MP3.'
      )
    } catch (err) {
      setStatus('')
      setError('An error occurred while generating speech')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          Text to Speech Generator
        </h1>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="text"
              render={({ field }) => (
                <FormItem hasDescription>
                  <FormLabel>Enter Text</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Type or paste your text here..."
                      className="resize-none"
                      rows={6}
                      {...field}
                      ref={(el) => {
                        field.ref(el)
                        textareaRef.current = el
                      }}
                    />
                  </FormControl>
                  <div className="flex justify-between gap-4">
                    <FormDescription>
                      Up to {MAX_TEXT_LENGTH.toLocaleString('en-US')} characters. Pronunciation fixes count toward the limit.
                    </FormDescription>
                    {/* Visual count only: hidden from screen readers so it is
                        not announced on every keystroke. Threshold changes are
                        announced through the status region instead. */}
                    <span
                      aria-hidden="true"
                      className={`text-sm tabular-nums ${
                        textLength > MAX_TEXT_LENGTH
                          ? 'text-destructive'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {textLength.toLocaleString('en-US')} /{' '}
                      {MAX_TEXT_LENGTH.toLocaleString('en-US')}
                    </span>
                  </div>
                  <FormMessage />
                  <PronunciationTools
                    textareaRef={textareaRef}
                    text={form.watch('text') ?? ''}
                    setText={(value) =>
                      form.setValue('text', value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    voice={form.watch('voice')}
                    voiceLanguage={selectedLanguage}
                    maxLength={MAX_TEXT_LENGTH}
                    announce={setStatus}
                    onUsage={setUsage}
                  />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="language"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Language</FormLabel>
                  <FormControl>
                    <NativeSelect
                      {...field}
                      onChange={(event) => {
                        const value = event.target.value
                        field.onChange(value) // 1. Update the language field
                        // 2. Find the first available voice for the new language
                        const firstVoice = allVoices.find(
                          (v) => v.language === value
                        )
                        // 3. Automatically set the voice field to that first voice
                        if (firstVoice) {
                          form.setValue('voice', firstVoice.value)
                          // The voice changes automatically; announce it to screen readers
                          setStatus(`Voice set to ${firstVoice.label}.`)
                        }
                      }}
                    >
                      {languages.map((language) => (
                        <option key={language.value} value={language.value}>
                          {language.label}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="voice"
              render={({ field }) => (
                <FormItem hasDescription>
                  <FormLabel>Select Voice</FormLabel>
                  <div className="flex flex-wrap items-center gap-2">
                    <FormControl>
                      <NativeSelect {...field}>
                        {availableVoices.map((voice) => (
                          <option key={voice.value} value={voice.value}>
                            {voice.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    {selectedVoice && (
                      <VoiceSampleButton
                        sampleUrl={selectedVoice.sampleUrl}
                        voiceLabel={selectedVoice.label}
                        announce={setStatus}
                      />
                    )}
                  </div>
                  <FormDescription>
                    All voices are standard neural voices included in the
                    Azure free tier.
                    {voiceSource === 'fallback' &&
                      ' Showing a short built-in list because the full list could not be loaded.'}
                  </FormDescription>
                  <FormMessage />
                  {/* Microsoft's gallery plays its own samples, so listening
                      there uses none of this app's speech quota. */}
                  <p className="text-sm text-muted-foreground">
                    Not sure which voice to pick?{' '}
                    <a
                      href="https://speech.microsoft.com/portal/voicegallery"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Listen to voice samples in the Microsoft Voice Gallery
                      <ExternalLink
                        aria-hidden="true"
                        className="ml-1 inline h-3.5 w-3.5 align-[-0.125em]"
                      />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </p>
                </FormItem>
              )}
            />

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Speech'
              )}
            </Button>

            <UsageMeter usage={usage} />

            {preview && (
              <section
                aria-labelledby="preview-heading"
                className="space-y-3 rounded-lg border p-4"
              >
                <h2
                  id="preview-heading"
                  className="text-base font-semibold text-gray-800"
                >
                  Preview
                </h2>
                {/* No autoplay: the user starts playback. */}
                <audio
                  controls
                  src={preview.url}
                  aria-label="Generated speech preview"
                  className="w-full"
                />
                <Button
                  asChild
                  variant="outline"
                  className="w-full border-input"
                >
                  <a href={preview.url} download={preview.filename}>
                    <Download aria-hidden="true" className="mr-2 h-4 w-4" />
                    Download MP3
                  </a>
                </Button>
              </section>
            )}

            {/* Polite live region: announces progress/completion to screen readers */}
            <p role="status" className="sr-only">
              {status}
            </p>
          </form>
        </Form>
      </div>
    </main>
  )
}
