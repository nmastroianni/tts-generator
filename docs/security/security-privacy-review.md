# Security and Privacy Review: Text to Speech Generator

| | |
|---|---|
| **Review date** | 2026-12-16 |
| **Version reviewed** | `0.1.0`, commit _TODO_ |
| **Reviewer** | _TODO_ |
| **Deployment model** | Run locally on each instructional designer's computer. No central server. |
| **Related documents** | [Data handling statement](data-handling-statement.md), [Dependency audit](dependency-audit.md), [Deployment hardening](deployment-hardening.md) |

## 1. Summary

The app is small: one page, one server action, no database, no accounts, no secrets in the code. Its local attack surface is small if it is run bound to `127.0.0.1`.

The **main risks are not in the app's own code**:

1. **Text typed into the app is sent to Microsoft.** Speech is synthesized by an online Microsoft service, not on the local machine. See section 4.
2. **The Microsoft endpoint is accessed through an unofficial library** that presents itself as the Edge browser. There is no contract, API key, or SLA, and use may be outside Microsoft's terms.
3. **That library is licensed GPL-3.0-only**, which has implications for redistributing this repository.
4. **By default, Next.js listens on all network interfaces (`0.0.0.0`).** Unless started with `-H 127.0.0.1`, other devices on the same network can reach the app.

These need a decision by your security and legal offices. This document describes them and does not resolve them.

## 2. System description

| Component | Detail |
|---|---|
| Framework | Next.js 16.5.0 (App Router), React 19.3.1, TypeScript |
| Runtime | Node.js or Bun, started by the user (`bun run start`) |
| UI | One page (`app/page.tsx`): text area, language select, voice select, button |
| Server logic | One server action, `generateSpeech(text, voice)` in `app/actions.ts` |
| TTS client | `@andresaya/edge-tts` 1.9.1, which opens a WebSocket to Microsoft |
| Persistence | Two browser cookies (language, voice). No files, database, or logs of user text on disk. |
| Authentication | None (single local user) |

### Data flow

```mermaid
flowchart LR
    U[Designer's browser] -- "1. text + voice (localhost HTTP POST)" --> S[Local Next.js server]
    S -- "2. text + voice (TLS WebSocket)" --> M[(Microsoft Edge TTS service<br/>speech.platform.bing.com<br/>api.msedgeservices.com)]
    M -- "3. MP3 audio" --> S
    S -- "4. MP3 as base64" --> U
    U -- "5. user previews, then chooses Download MP3" --> D[Designer's Downloads folder]
```

**Trust boundaries:** (a) the browser and the local server share a machine but not a process, (b) the local machine and the internet, (c) the network around the machine, if the server listens beyond localhost.

## 3. Assets

| Asset | Sensitivity | Where it lives |
|---|---|---|
| Text typed by the designer | Depends on content. Could be unpublished course material, or student information if misused. | Browser memory, the local server's memory during the request, and Microsoft's service during synthesis |
| Generated MP3 | Same as the text | Browser memory (preview), then the Downloads folder if the user chooses to download |
| Language and voice preference | Not sensitive | Browser cookies |
| Source code | Low | Repository |

## 4. Data-flow and privacy findings

**Verified by source review** of `node_modules/@andresaya/edge-tts/dist` and `app/actions.ts`:

- Text and voice name are sent to `wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1` and `speech.platform.bing.com/consumer/speech/synthesize/readaloud`, over TLS.
- The library sends a hard-coded client token, a spoofed Edge browser `User-Agent`, and an `Origin` of a Chrome extension. It is designed to look like Microsoft Edge's "Read Aloud" feature.
- The library writes files only in its optional `toFile` methods. The app uses `synthesizeStream` and never writes audio to disk.
- The app has no analytics, telemetry, error-reporting service, or third-party scripts. The page loads no remote assets at runtime (fonts are downloaded at build time and self-hosted).
- `console.error` logs the error object on a synthesis failure. It does not log the input text.

**Observed network behavior (2026-12-16).** The production build was started with `bun run start` and used to generate an MP3 from the sample text "This is a test." While the request ran, the server process's established connections were sampled with `lsof`. Exactly one non-local connection appeared: TLS (port 443) to `23.207.10.101`, which `api.msedgeservices.com` resolves to (an Akamai-hosted address). The result was a valid MP3 file (11,808 bytes). The server listened on `127.0.0.1:3000` only. This was a sampled observation of one request, not a full packet capture.

**What this means:** Microsoft receives every string the designer submits, along with the designer's IP address. Microsoft's retention of it is not under your institution's control, because no agreement covers this endpoint.

**Recommendation for the institution:**
- Treat the tool as a *public cloud service* for classification purposes. Only text suitable for public or low-sensitivity use should be entered.
- Prohibit student records, grades, assessments with answer keys, or anything covered by FERPA, HIPAA, or a research agreement.
- If that is unacceptable, replace the TTS engine with one the institution has a contract for, such as Azure Speech under a Microsoft agreement, or an offline engine. This is out of scope for this review.

## 5. Threat model (STRIDE-lite)

Assumes the intended deployment: one user, localhost only.

| # | Threat | Category | Likelihood | Impact | Current mitigation | Residual |
|---|---|---|---|---|---|---|
| T1 | Text disclosed to a third party (Microsoft) | Information disclosure | **Certain by design** | Medium | Documented. Usage guidance in the data handling statement. | **Open**, needs an institutional decision |
| T2 | Service stops working or changes without notice | Availability | Medium | Low | None. Unofficial endpoint, no SLA. | Open, accepted risk |
| T3 | Other devices on the network call the app | Spoofing, elevation | Medium if started with defaults | Low–Medium (they can use the user's connection to Microsoft and consume memory) | Hardening guide: start with `-H 127.0.0.1`. | Low if followed |
| T4 | A web page the designer visits calls the local server | CSRF | Low | Low | Next.js checks `Origin` against `Host` for server actions. `X-Frame-Options: DENY`. | Low |
| T5 | Oversized or malformed input exhausts memory | Denial of service | Low | Low | Server-side limit of 5,000 characters. Voice checked against an allowlist. Non-string input rejected. | Low |
| T6 | Malicious or compromised dependency | Tampering | Low | High | `bun audit` is clean (467 packages). Lockfile committed. See dependency audit. | Low–Medium, depends on update practice |
| T7 | Secrets leaked from the repository | Information disclosure | Low | High | No secrets in source or git history. A stale, untracked `.env.local` exists on the developer machine. | Low once that file is deleted before distribution |
| T8 | Cross-site scripting | Tampering | Low | Low | React escapes output. The app renders no user HTML and does not use `dangerouslySetInnerHTML`. | Low |
| T9 | Cookie tampering | Tampering | Low | Negligible | Cookie values are checked against the known list before use. | Negligible |
| T10 | Licensing non-compliance (GPL-3.0) | Legal | Medium | Medium | Disclosed in this document. | **Open**, needs legal review |

## 6. Findings from the code review

| ID | Finding | Status |
|---|---|---|
| S-1 | The server action took `text` and `voice` with no validation. It is reachable by direct POST (per the Next.js Data Security guide). | **Fixed.** Types, length (5,000), and voice allowlist are checked server-side (`app/actions.ts`, `lib/tts-options.ts`). Tested with empty, non-string, oversized, unknown, and injection-style voice values. |
| S-2 | No security response headers. | **Fixed.** `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` in `next.config.ts`. `X-Powered-By` removed. |
| S-3 | Default bind address is `0.0.0.0`. | **Fixed.** The `dev` and `start` scripts in `package.json` now pass `-H 127.0.0.1`. The hardening guide still tells users to verify the listening address. |
| S-4 | No Content-Security-Policy. | **Open, low.** A strict CSP needs nonces for Next.js inline scripts. The risk on localhost is low. |
| S-5 | Preference cookies lack `Secure` and `SameSite` attributes. `HttpOnly` is impossible, because they are set client-side. | Accepted: non-sensitive values, and `localhost` is served over HTTP. |
| S-6 | Unused Firebase configuration and a service-account key in the untracked file `.env.local`. | **Action required** before distribution: delete the file. If the key is live, revoke it in the Firebase console. |
| S-7 | ESLint cannot run: `typescript-eslint` does not support the installed TypeScript 7.0. | **Open.** Pin TypeScript to a supported version or update the lint tooling so static checks work. |
| S-8 | Commented-out debug code in `app/page.tsx`. | Fixed (removed). |

## 7. Licensing note

| Package | License | Note |
|---|---|---|
| `@andresaya/edge-tts` | **GPL-3.0-only** | Copyleft. Distributing software that includes it generally means distributing under GPL-3.0-compatible terms, with source. Your counsel or open-source office should decide whether distributing this repo inside the institution counts as distribution. |
| `@img/sharp-libvips-darwin-arm64` | LGPL-3.0-or-later | Optional native library used by Next.js image optimization. The app does not use `next/image`. |
| All others (37 of 39 runtime packages) | MIT, Apache-2.0, ISC, BSD-3-Clause, CC-BY-4.0 | Permissive |

The project itself has no license file. Add one that matches the decision above.

## 8. Residual risk statement

With the fixes in this review, the localhost-only deployment, and the usage restrictions in the data handling statement, the technical risk to the designer's machine is low. The residual risks that need an institutional decision are T1 (text sent to Microsoft), T2/T10 (unofficial endpoint, no SLA, GPL licensing), and acceptance of an uncontracted third-party service.

## 9. Approvals

| Role | Name | Date | Decision |
|---|---|---|---|
| Author | | | |
| Information security | | | |
| Accessibility office | | | |
| Legal / OSS licensing | | | |
