# Accessibility: Known Issues and Roadmap

## Open

| ID | Issue | WCAG | Severity | Plan |
|---|---|---|---|---|
| A-2 | While the language or voice dropdown is open, Radix UI hides the page from assistive technology (`aria-hidden`). axe reports this as `aria-hidden-focus`. | 4.1.2 | Low (monitor) | Verified with VoiceOver: dropdowns can be navigated and operated. Re-run the axe scan and VoiceOver test M-6 after any Radix UI or Next.js update. Test NVDA/JAWS if the team uses Windows. If a regression appears, replace the Radix `Select` with a native `<select>`. |
| A-3 | Remaining manual tests: forced-colors / increased contrast (M-5), zoom on a real display (M-7), voice control (M-8), NVDA (M-9). The VoiceOver tester, date, and versions are still placeholders in the test log. | Several | Process | Complete the tests and update the [test log](test-log.md) and the ACR. |
| A-4 | No audio preview. Designers must download and open the MP3 to hear it. A blind designer can still do this, but a preview with controls would be easier for everyone. | None (usability) | Low | Add an `<audio controls>` element that plays the generated blob before download. |
| A-5 | Dark-mode CSS variables remain from the template. The page is hard-coded white, so they are unused, but the darkened tokens in `:root` were not mirrored for `.dark`. | 1.4.11 | Low | Either delete the dark theme block or mirror the contrast changes. |

## Resolved

- **A-1** (3.3.2): the character limit is now shown under the text area with a live count and threshold announcements.
- See "Findings fixed during this evaluation" in the [test log](test-log.md).

## Guidance for designers using the output

The app's UI conformance does not make the audio accessible by itself:

- Keep the input text. It is the transcript for the audio.
- When embedding the MP3 in a course page or video, provide a transcript or captions.
- Use plain text with punctuation for natural pacing. Spell out abbreviations and acronyms where the voice mispronounces them.
- Choose the voice whose language matches the text. A mismatched voice reads text unintelligibly.

## Review cadence

Re-run the automated scans and the keyboard checks whenever `app/page.tsx`, `components/ui/*`, `app/globals.css`, or the Next.js or Radix UI versions change. Re-issue the ACR at least yearly.
