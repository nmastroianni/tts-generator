'use client'

import { useState, useMemo } from 'react'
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

export default function TextToSpeech() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      text: '',
      language: 'en-US',
      voice: 'en-US-AriaNeural',
    },
  })

  const selectedLanguage = form.watch('language')

  const availableVoices = useMemo(() => {
    return allVoices.filter((voice) => voice.language === selectedLanguage)
  }, [selectedLanguage])

  // Reset voice when language changes if current voice is not available
  const handleLanguageChange = (newLanguage: string) => {
    form.setValue('language', newLanguage)
    const currentVoice = form.getValues('voice')
    const isVoiceAvailable = allVoices.some(
      (v) => v.value === currentVoice && v.language === newLanguage
    )
    if (!isVoiceAvailable && availableVoices.length > 0) {
      const firstVoiceForLanguage = allVoices.find(
        (v) => v.language === newLanguage
      )
      if (firstVoiceForLanguage) {
        form.setValue('voice', firstVoiceForLanguage.value)
      }
    }
  }

  const onSubmit = async (values: FormValues) => {
    setError('')
    setLoading(true)

    try {
      const result = await generateSpeech(values.text, values.voice)

      if (!result.success) {
        setError(result.error || 'Failed to generate speech')
        return
      }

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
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
                    onValueChange={handleLanguageChange}
                    defaultValue={field.value}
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
