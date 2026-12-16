# Accessibility Conformance Report (VPAT® 2.5, WCAG 2.2 Edition)

| | |
|---|---|
| **Name of product** | Text to Speech Generator (`tts-generator`) |
| **Product version** | `0.1.0`, git commit: _TODO: fill in the commit hash after committing the changes in this report_ |
| **Report date** | 2026-12-16 |
| **Evaluator** | _TODO: name, role, institution_ |
| **Contact** | _TODO: email_ |
| **Standard evaluated** | WCAG 2.2, Levels A and AA |
| **Product description** | A single-page web app run **locally** on the user's computer. The user types text, chooses a language and a voice, and the app generates audio that can be previewed in the page and then downloaded as an MP3. |
| **Intended users** | Instructional designers using it to produce narration audio |

> This is a self-assessment, not a third-party audit. The "Evaluation methods" section lists what was tested, and [test-log.md](test-log.md) holds the raw results. **VoiceOver (macOS, Safari) testing was performed manually** by the evaluator (see tests M-1, M-2, M-3/M-4 and M-6 in the test log). The audio preview and the native dropdowns were added after that testing, so M-1 and M-6 (run on the earlier custom dropdowns), M-3 (reworded completion message) and the new M-10 (preview player) need a VoiceOver re-test. Voice Control testing (M-8) found problems with the earlier dropdowns, which the native dropdowns are intended to fix. It needs to be re-run in Safari and Edge. Testing with NVDA or JAWS, forced-colors review, and zoom checks on a real display are not yet done. Complete the remaining manual tests and fill in the placeholders before submitting this report.

## Scope

**In scope:** the application's user interface: the one page (`/`), its form controls, validation messages, and status messages.

**Out of scope:**
- The MP3 files the app produces. Their accessibility (transcripts, captions on any video they are embedded in) depends on how designers use them. Audio-only content needs a text alternative, and the app's input text can serve as that transcript.
- The browser, operating system, and assistive technology.
- Next.js development-mode overlays (`bun dev`). The report evaluates the production build (`bun run build` and `bun run start`).

## Evaluation methods

- Automated: axe-core 4.14.1 in Google Chrome via Playwright (WCAG 2.0, 2.1, and 2.2 A/AA rules plus best practices). It ran at 1280px, at a 320px viewport, and in the validation-error state, and with the audio preview showing.
- Scripted browser checks: tab order, focus indicator, keyboard-only operation, target size, text-spacing override, reflow, and forced-colors rendering.
- Computed contrast measurements for control borders, the focus ring, and muted text.
- Source review of `app/page.tsx`, `app/layout.tsx`, and `components/ui/*`.
- Manual: VoiceOver (macOS, Safari): form navigation, validation errors, status announcements, and dropdown operation (performed on the earlier custom dropdowns, now replaced). Tester, date, and versions are recorded in the test log (placeholders to complete).
- **Pending:** NVDA or JAWS on Windows if available, forced-colors review, zoom on a real display, and voice-control testing.

## Terms

- **Supports:** the functionality meets the criterion without known defects.
- **Partially Supports:** some functionality does not meet the criterion.
- **Does Not Support:** the majority of functionality does not meet the criterion.
- **Not Applicable:** the criterion does not apply to this product.

## WCAG 2.2 Level A and AA

| Criterion | Level | Conformance | Remarks |
|---|---|---|---|
| 1.1.1 Non-text Content | A | Supports | The only graphic is a decorative spinner icon, which is hidden from assistive technology. |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | Supports | The preview player plays audio generated from the text, and that text remains visible in the text area while the preview is shown. It serves as the text alternative. |
| 1.2.2 Captions (Prerecorded) | A | Not Applicable | No synchronized media. |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | Not Applicable | No video. |
| 1.2.4 Captions (Live) | AA | Not Applicable | No live media. |
| 1.2.5 Audio Description (Prerecorded) | AA | Not Applicable | No video. |
| 1.3.1 Info and Relationships | A | Supports | Visible labels are associated with controls. Validation messages are linked by `aria-describedby`. The page has `<main>` and one `<h1>`. |
| 1.3.2 Meaningful Sequence | A | Supports | DOM order matches visual order. |
| 1.3.3 Sensory Characteristics | A | Supports | Instructions do not rely on shape, color, or position. |
| 1.3.4 Orientation | AA | Supports | No orientation lock. |
| 1.3.5 Identify Input Purpose | AA | Not Applicable | There are no fields collecting personal information. |
| 1.4.1 Use of Color | A | Supports | Errors are shown as text, not only in red. |
| 1.4.2 Audio Control | A | Supports | Audio never plays automatically. Playback starts only when the user activates the player, which provides pause and volume controls. |
| 1.4.3 Contrast (Minimum) | AA | Supports | axe reports 0 violations in all page states. Muted text measures 4.74:1. |
| 1.4.4 Resize Text | AA | Supports | No loss of content or function at a 640px-wide viewport (equivalent to 200% zoom on a 1280px display). |
| 1.4.5 Images of Text | AA | Supports | No images of text. |
| 1.4.10 Reflow | AA | Supports | No horizontal scrolling at a 320px viewport. |
| 1.4.11 Non-text Contrast | AA | Supports | Control borders measure 3.95:1 and the focus ring 6.30:1 against the white card. Both were darkened during this evaluation (see known issues, resolved). |
| 1.4.12 Text Spacing | AA | Supports | No clipped or overlapping text with the spacing overrides applied. |
| 1.4.13 Content on Hover or Focus | AA | Supports | No hover or focus popups. The dropdown option lists are native browser controls and close with Escape. |
| 2.1.1 Keyboard | A | Supports | Tab, Enter, Space, and arrow keys operate every control, including the dropdowns. | The preview player and the Download MP3 link are also keyboard operable (Space plays and pauses). |
| 2.1.2 No Keyboard Trap | A | Supports | Tab order leaves the form. Escape closes an open dropdown list. The dropdowns are native `<select>` elements, so focus behavior is provided by the browser. |
| 2.1.4 Character Key Shortcuts | A | Not Applicable | The app defines no single-key shortcuts. |
| 2.2.1 Timing Adjustable | A | Supports | No time limits. |
| 2.2.2 Pause, Stop, Hide | A | Supports | The only motion is the loading spinner, which stops when generation finishes. |
| 2.3.1 Three Flashes | A | Supports | No flashing content. |
| 2.4.1 Bypass Blocks | A | Supports | Single-purpose page with a `<main>` landmark and no repeated blocks. |
| 2.4.2 Page Titled | A | Supports | Title is "Text to Speech Generator". |
| 2.4.3 Focus Order | A | Supports | Text, language, voice, then Generate. |
| 2.4.4 Link Purpose | A | Not Applicable | There are no links. |
| 2.4.5 Multiple Ways | AA | Not Applicable | Single-page application. |
| 2.4.6 Headings and Labels | AA | Supports | Descriptive labels and a single `<h1>`. |
| 2.4.7 Focus Visible | AA | Supports | A 3px ring plus a border color change on every control. |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Supports | No sticky or overlapping content. |
| 2.5.1 Pointer Gestures | A | Supports | Only single-pointer taps and clicks. |
| 2.5.2 Pointer Cancellation | A | Supports | The dropdowns are native `<select>` elements and the browser handles pointer behavior. Buttons and links activate on release. |
| 2.5.3 Label in Name | A | Supports | Visible labels match accessible names. |
| 2.5.4 Motion Actuation | A | Not Applicable | No motion-activated functions. |
| 2.5.7 Dragging Movements | AA | Not Applicable | No dragging. |
| 2.5.8 Target Size (Minimum) | AA | Supports | Every control is at least 36 CSS px tall and 139 px wide (minimum is 24×24). | The built-in controls of the audio player are drawn by the browser and are exempt as a user-agent control. |
| 3.1.1 Language of Page | A | Supports | `<html lang="en">`. |
| 3.1.2 Language of Parts | AA | Supports | UI text is English. Voice labels are person names. |
| 3.2.1 On Focus | A | Supports | Focus triggers no context change. |
| 3.2.2 On Input | A | Supports | Changing the language updates the voice choice, and the change is announced in a status region. Focus and page do not change. |
| 3.2.3 Consistent Navigation | AA | Not Applicable | No repeated navigation. |
| 3.2.4 Consistent Identification | AA | Supports | One page. |
| 3.2.6 Consistent Help | A | Not Applicable | No help mechanism is provided. |
| 3.3.1 Error Identification | A | Supports | Field errors appear as text, and focus moves to the invalid field. Server errors appear in a `role="alert"` region. |
| 3.3.2 Labels or Instructions | A | Supports | Every field has a visible label. The 5,000-character limit is stated under the text area ("Up to 5,000 characters.") and linked to the field with `aria-describedby`. A visible character count turns to the error color when exceeded. Reaching 90% of the limit and exceeding it are each announced once through the status region. |
| 3.3.3 Error Suggestion | AA | Supports | Messages say what to correct (for example, the character limit). |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | Not Applicable | No legal, financial, or stored-data transactions. |
| 3.3.7 Redundant Entry | A | Supports | No information is entered twice. |
| 3.3.8 Accessible Authentication (Minimum) | AA | Not Applicable | No authentication. |
| 4.1.2 Name, Role, Value | A | Supports | All controls have names, roles, and values, and axe reports 0 violations in every tested state. The dropdowns are native `<select>` elements (they replaced custom Radix UI menus, which hid the page from assistive technology while open and could not be opened by name in Safari with Voice Control). VoiceOver verification of the earlier custom dropdowns does not carry over, so a re-test of the native ones is pending (M-1, M-6). NVDA/JAWS not yet tested. |
| 4.1.3 Status Messages | AA | Supports | Progress, completion, limit warnings, and voice changes are announced through a `role="status"` region. Errors use `role="alert"`. VoiceOver confirmed the original announcements (M-4 and M-3 as first run). The completion message was reworded for the preview flow and needs a VoiceOver re-test (M-3, M-10). |

_WCAG 2.2 removed 4.1.1 Parsing._

## Summary

| Conformance | Count |
|---|---|
| Supports | 41 |
| Partially Supports | 0 |
| Does Not Support | 0 |
| Not Applicable | 14 |
| **Total** | 55 (all WCAG 2.2 A and AA criteria) |

## Legal disclaimer

This report reflects the evaluation described above and is provided for information. It is not a guarantee of conformance and does not constitute legal advice. Assistive-technology behavior varies across browsers and versions.
