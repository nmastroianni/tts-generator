/** Turns base64 MP3 data from the server into a playable in-memory URL. */
export function base64ToObjectUrl(base64: string, type = 'audio/mpeg'): string {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes], { type }))
}
