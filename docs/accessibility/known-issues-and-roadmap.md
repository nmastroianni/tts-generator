# Accessibility: Known Issues and Roadmap

## Open

| ID | Issue | WCAG | Severity | Plan |
|---|---|---|---|---|
| A-2 | Voice Control re-test in Safari and Edge after the dropdowns were replaced by native selects (M-8 round 2). The text area ("Click Enter Text") also failed in Safari in round 1 and has not changed. If it still fails in Safari, record it and consider adding an `aria-label` or visible-text match. | 2.5.3 (usability) | Medium until re-tested | Run M-8 round 2 and record the result. |
| A-3 | Remaining manual tests: VoiceOver re-test of the native dropdowns, the new completion message, and the preview player (M-1, M-3, M-6, M-10), forced-colors / increased contrast (M-5), zoom on a real display (M-7), voice control (M-8), NVDA (M-9). The VoiceOver tester, date, and versions are still placeholders in the test log. | Several | Process | Complete the tests and update the [test log](test-log.md) and the ACR. |
| A-5 | Dark-mode CSS variables remain from the template. The page is hard-coded white, so they are unused, but the darkened tokens in `:root` were not mirrored for `.dark`. | 1.4.11 | Low | Either delete the dark theme block or mirror the contrast changes. |

## Resolved

- **A-1** (3.3.2): the character limit is now shown under the text area with a live count and threshold announcements.
- **A-4** (usability): generated audio can now be previewed in the page before downloading. Generating no longer downloads anything.
- **Dropdowns:** custom Radix UI menus replaced by native `<select>` elements with spoken-form labels ("English, United Kingdom", "Aria, female"). This removed the page-hiding behavior, the Safari Voice Control failure, the missing dismiss command, and the hard-to-speak parenthesized labels. It also removed 35 runtime packages.
- See "Findings fixed during this evaluation" in the [test log](test-log.md).

## Guidance for designers using the output

The app's UI conformance does not make the audio accessible by itself:

- Keep the input text. It is the transcript for the audio.
- When embedding the MP3 in a course page or video, provide a transcript or captions.
- Use plain text with punctuation for natural pacing. Spell out abbreviations and acronyms where the voice mispronounces them.
- Choose the voice whose language matches the text. A mismatched voice reads text unintelligibly.

## Review cadence

Re-run the automated scans and the keyboard checks whenever `app/page.tsx`, `components/ui/*`, `app/globals.css`, or the Next.js version changes. Re-issue the ACR at least yearly.
