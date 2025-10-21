'use client'

import { useState, useMemo, useEffect } from 'react'
import Cookies from 'js-cookie'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { generateSpeech } from './actions'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2 } from 'lucide-react'

const formSchema = z.object({
  text: z.string().min(1, 'Please enter some text'),
  language: z.string().min(1, 'Please select a language'),
  voice: z.string().min(1, 'Please select a voice'),
})

type FormValues = z.infer<typeof formSchema>

const allVoices = [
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

const languages = [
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

function getInitialFormValues() {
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
  return {
    text: '',
    language: 'en-US',
    voice: 'en-US-AriaNeural',
  }
}

export default function TextToSpeech() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getInitialFormValues(),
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
  }, [setValue])

  // useEffect(() => {
  //   // --- DEBUGGING START ---
  //   console.log('--- TTS DEBUG: useEffect triggered ---')

  //   const savedLanguage = Cookies.get('tts-language')
  //   const savedVoice = Cookies.get('tts-voice')

  //   console.log('Read from cookies:')
  //   console.log('  -> Language:', savedLanguage)
  //   console.log('  -> Voice:', savedVoice)

  //   const isValidLanguage = languages.some((l) => l.value === savedLanguage)
  //   const isValidVoice = allVoices.some((v) => v.value === savedVoice)

  //   console.log('Validation checks:')
  //   console.log('  -> Is Language Valid?', isValidLanguage)
  //   console.log('  -> Is Voice Valid?', isValidVoice)

  //   if (isValidLanguage && isValidVoice && savedLanguage && savedVoice) {
  //     console.log('✅ SUCCESS: All checks passed. Calling setValue...')
  //     setValue('language', savedLanguage, { shouldDirty: false })
  //     setValue('voice', savedVoice, { shouldDirty: false })
  //   } else {
  //     console.log('❌ FAILED: Checks did not pass. Using default form values.')
  //   }
  //   console.log('--- TTS DEBUG: useEffect complete ---')
  //   // --- DEBUGGING END ---
  // }, [setValue])

  const selectedLanguage = form.watch('language')

  const availableVoices = useMemo(() => {
    return allVoices.filter((voice) => voice.language === selectedLanguage)
  }, [selectedLanguage])

  // Reset voice when language changes if current voice is not available

  const onSubmit = async (values: FormValues) => {
    setError('')
    setLoading(true)

    try {
      const result = await generateSpeech(values.text, values.voice)

      if (!result.success) {
        setError(result.error || 'Failed to generate speech')
        return
      }

      Cookies.set('tts-language', values.language, { expires: 365 })
      Cookies.set('tts-voice', values.voice, { expires: 365 })

      // Convert base64 to blob and download
      const binaryString = atob(result.audio!)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: 'audio/mpeg' })

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `speech-${Date.now()}.mp3`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      setError('An error occurred while generating speech')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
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
                <FormItem>
                  <FormLabel>Enter Text</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Type or paste your text here..."
                      className="resize-none"
                      rows={6}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="language"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Language</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value) // 1. Update the language field
                      // 2. Find the first available voice for the new language
                      const firstVoice = allVoices.find(
                        (v) => v.language === value
                      )
                      // 3. Automatically set the voice field to that first voice
                      if (firstVoice) {
                        form.setValue('voice', firstVoice.value)
                      }
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a language" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {languages.map((language) => (
                        <SelectItem key={language.value} value={language.value}>
                          {language.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="voice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Voice</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a voice" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableVoices.map((voice) => (
                        <SelectItem key={voice.value} value={voice.value}>
                          {voice.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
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
          </form>
        </Form>
      </div>
    </div>
  )
}
