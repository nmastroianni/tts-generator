# Accessibility Test Log

Evidence supporting the [ACR](ACR-VPAT-2.5-WCAG-2.2.md). Dates are 2026-12-16 unless stated.

## Environment

| Item | Value |
|---|---|
| App build | Production (`bun run build`, then `next start -H 127.0.0.1`) |
| Browser | Google Chrome (headless), macOS |
| Automation | Playwright Core 1.66.0, axe-core 4.14.1 |
| axe rule sets | `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice` |
| Scripts | [`scripts/run-axe.mjs`](scripts/run-axe.mjs), [`scripts/browser-checks.mjs`](scripts/browser-checks.mjs) |
| Raw output | [`axe-results-2026-12-16.json`](axe-results-2026-12-16.json) |

## Automated results (axe)

| State | Violations | Needs review | Passes |
|---|---|---|---|
| Desktop 1280×800 | 0 | 0 | 33 |
| Reflow 320×640 | 0 | 0 | 33 |
| Validation-error state | 0 | 0 | 33 |

Earlier builds had a fourth state, "dropdown open", with four findings (`aria-hidden-focus`, `landmark-one-main`, `page-has-heading-one`, `region`). They came from the custom Radix UI dropdowns, which hid the rest of the page while open. The dropdowns are now native `<select>` elements, that state no longer exists, and the scan list above is complete.

### Findings fixed during this evaluation

| Finding | Source | Fix |
|---|---|---|
| Page title "Create Next App" | Code review | Set in `app/layout.tsx` |
| No `<main>` landmark | Code review, axe | `<main>` in `app/page.tsx` |
| No status announcement while generating or on completion | Code review | `role="status"` live region |
| Voice changes silently when the language changes | Code review | Announced in the status region |
| `aria-describedby` pointed at a non-existent element (axe "needs review") | axe | `components/ui/form.tsx` references only the error message |
| Control borders about 1.3:1 against white (WCAG 1.4.11) | Computed contrast | `--input` darkened in `app/globals.css` |
| Focus ring about 1.7:1, light gray at 50% opacity | Computed contrast | `--ring` set to a blue |
| Character limit stated only after it was exceeded (3.3.2) | ACR review | Hint and visible count under the text area, linked with `aria-describedby`. Threshold announcements (90%, over) sent once to the status region. `FormItem` gained a `hasDescription` prop so the reference never dangles. |

A contrast flag on a dropdown item during the first scan disappeared when the scan waited for the open animation to finish. It was a mid-animation measurement, not a defect.

### Re-verification after the character-limit change

Run against the production build on `127.0.0.1:3100` (a development server on another port was not used, since dev mode adds an overlay and extra elements): axe gave 0 violations and 0 needs-review in the default, 320px, and error states, and and no open-dropdown findings (the custom dropdowns were later replaced by native selects). The text area's `aria-describedby` resolved to existing elements both before and after an error, including in the server-rendered HTML. Typing 11 characters produced no announcements. Crossing 90% and exceeding 5,000 each produced exactly one announcement.

## Scripted browser checks

| Check | Result |
|---|---|
| Tab order | Text, language, voice, Generate button, then leaves the page |
| Focus indicator | Visible on every control (3px ring plus border color) |
| Empty submit | Focus moves to the text area. `aria-invalid="true"`, message linked by `aria-describedby` |
| 5,001 characters | "Text must be 5000 characters or fewer" |
| Keyboard dropdown (native select) | Tab focuses it. Typing "French" selects it. The language and the voice both update, and "Voice set to Denise, female." is announced in the status region |
| Target size | Every control is at least 36 CSS px tall and 139 px wide |
| Text-spacing override (line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em) | No clipped elements |
| Viewport 640px and 320px | No horizontal overflow |
| End-to-end generate and download (text "This is a test.") | Recorded before the preview feature. Generation downloaded a valid MP3 (11,808 bytes) automatically. Superseded by the preview results below. |
| Forced colors and reduced motion | Screenshot captured. **Visual review pending** (M-5) |

### Contrast measurements (sRGB, against white)

| Item | Ratio | Required |
|---|---|---|
| Control border | 3.95:1 | 3:1 |
| Focus ring color | 6.30:1 | 3:1 |
| Muted/placeholder text | 4.74:1 | 4.5:1 |

### Preview feature (scripted, production build on 127.0.0.1:3100)

Script: [`scripts/preview-e2e.mjs`](scripts/preview-e2e.mjs). Sample text "This is a test." was sent to the Microsoft service.

| Check | Result |
|---|---|
| Generating triggers a download | No (0 downloads) |
| Audio element | `blob:` source, `autoplay` false, paused, 1.97 s duration, labelled "Generated speech preview" |
| Status region | "Speech generated. Use the preview player to listen, then choose Download MP3." |
| axe with the preview visible | 0 violations, 0 needs review |
| 320px reflow with the preview visible | No horizontal overflow |
| Space on the focused player | Playback starts |
| Tab from Generate to the Download link | Reachable (7 Tab presses, which includes the browser player's internal controls) |
| Download MP3 link | Downloaded `speech-<timestamp>.mp3`, 11,808 bytes |
| Edit the text after generating | Preview section removed, so stale audio cannot be downloaded |

Chrome was used. Safari's player was not automated, hence M-10.

## Manual tests still to do

Record the tester, date, browser/AT versions, and result for each.

| # | Test | Result |
|---|---|---|
| M-1 | VoiceOver + Safari: navigate by headings and landmarks, then by form controls. Each field announces its label, role, and value. | | Run by evaluator (VoiceOver) on the earlier custom dropdowns. **Re-test needed** for the native selects. Tester: TODO · Date: TODO · macOS/Safari/VoiceOver versions: TODO |
| M-2 | VoiceOver: submit empty. The error is announced and focus lands on the text area. | | Done by evaluator (VoiceOver). Tester: TODO · Date: TODO · macOS/Safari/VoiceOver versions: TODO |
| M-3 | VoiceOver: generate speech. "Generating speech" is announced, then "Speech generated. Use the preview player to listen, then choose Download MP3." | Run by evaluator against the earlier wording ("...has been downloaded"). **Re-test needed** for the current message. |
| M-4 | VoiceOver: change the language. "Voice set to …" is announced. | | Done by evaluator (VoiceOver). Tester: TODO · Date: TODO · macOS/Safari/VoiceOver versions: TODO |
| M-5 | macOS Increase Contrast / Windows High Contrast: all controls and focus remain visible. Review `forced-colors.png` from `browser-checks.mjs`. | |
| M-6 | VoiceOver: open a dropdown. The options are announced, Escape closes it, and focus returns to the trigger. This resolves ACR criterion 4.1.2. | | Run by evaluator (VoiceOver) on the earlier custom dropdowns. **Re-test needed**: with native selects, open the list, pick an option, and close with Escape. Tester: TODO · Date: TODO · macOS/Safari/VoiceOver versions: TODO |
| M-7 | Browser zoom to 200% and 400% on a real display. | |
| M-8 | Voice control (Voice Control on macOS) or switch access: say "click Generate Speech". | | **Round 1 (custom dropdowns), evaluator:** Safari: "Click Enter Text" did not focus the text area and "Click Select Language" did not open the menu. Edge: worked. An open menu had no obvious voice command to dismiss it. "Click English (UK)" was not recognized while "Click French" was. **Fix made:** native selects and spoken-form labels without parentheses. **Round 2 needed** in Safari and Edge: say "Click Enter Text", "Click Select Language", "Click English, United Kingdom", then "Press Escape" with a list open. Tester/date/versions: TODO |
| M-9 | Windows with NVDA, if the team uses Windows. | |
| M-10 | VoiceOver + Safari: after generating, move to the Preview section. The player is announced as "Generated speech preview", play and pause work, the Download MP3 link is reachable and announced as a link, and editing the text removes the preview. | |

## How to reproduce

```bash
bun run build && bun run start -- -H 127.0.0.1 -p 3100 &
mkdir /tmp/a11y-tools && cd /tmp/a11y-tools && npm init -y && npm install playwright-core axe-core
cp <repo>/docs/accessibility/scripts/*.mjs .
node run-axe.mjs http://127.0.0.1:3100/ axe-results.json
node browser-checks.mjs
```

The scripts use your installed Google Chrome. Review pinned versions before installing in an environment with software-approval rules.
