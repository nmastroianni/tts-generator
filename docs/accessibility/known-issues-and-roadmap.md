# Accessibility: Known Issues and Roadmap

## Open

| ID | Issue | WCAG | Severity | Plan |
|---|---|---|---|---|
| A-1 | The 5,000-character limit is stated only after it is exceeded. | 3.3.2 | Low | Add a visible hint under the text area (a `FormDescription`) and include its id in `aria-describedby`. `components/ui/form.tsx` currently references only the error message, so the control needs to reference the description too. |
| A-2 | While the language or voice dropdown is open, Radix UI hides the page from assistive technology (`aria-hidden`). axe reports this as `aria-hidden-focus`. | 4.1.2 | Low, probably expected | Confirm with VoiceOver (test M-6). If it misbehaves, replace the Radix `Select` with a native `<select>`, which has the best assistive-technology support. |
| A-3 | Screen-reader and forced-colors testing is not yet done. | Several | Process | Complete manual tests M-1 to M-9 in the [test log](test-log.md) and update the ACR. |
| A-4 | No audio preview. Designers must download and open the MP3 to hear it. A blind designer can still do this, but a preview with controls would be easier for everyone. | None (usability) | Low | Add an `<audio controls>` element that plays the generated blob before download. |
| A-5 | Dark-mode CSS variables remain from the template. The page is hard-coded white, so they are unused, but the darkened tokens in `:root` were not mirrored for `.dark`. | 1.4.11 | Low | Either delete the dark theme block or mirror the contrast changes. |

## Resolved in this evaluation

See "Findings fixed during this evaluation" in the [test log](test-log.md).

## Guidance for designers using the output

The app's UI conformance does not make the audio accessible by itself:

- Keep the input text. It is the transcript for the audio.
- When embedding the MP3 in a course page or video, provide a transcript or captions.
- Use plain text with punctuation for natural pacing. Spell out abbreviations and acronyms where the voice mispronounces them.
- Choose the voice whose language matches the text. A mismatched voice reads text unintelligibly.

## Review cadence

Re-run the automated scans and the keyboard checks whenever `app/page.tsx`, `components/ui/*`, `app/globals.css`, or the Next.js or Radix UI versions change. Re-issue the ACR at least yearly.
