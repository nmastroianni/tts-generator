@AGENTS.md

# Text to Speech Generator

A small local Next.js app that turns text into an MP3. Speech comes from
Azure AI Speech on the free tier (500,000 characters a month), using the
owner's own key. `main` still uses the older Edge connection. The Azure work
lives on feature branches.

## Stack

- Next.js 16 (App Router, Turbopack) and React 19. Read `AGENTS.md` and the
  docs in `node_modules/next/dist/docs/` before changing Next.js code.
- TypeScript, Tailwind CSS 4, shadcn-style components in `components/ui/`,
  react-hook-form and zod.
- Bun runs the scripts and tests.

## Commands

```bash
bun install --frozen-lockfile
bun run dev            # http://127.0.0.1:3000
bun run test           # scripts/test-pronunciation.ts (no network, Azure is stubbed)
bun run check-presets  # sends every preset to Azure: spends about 2,700 characters
bun run lint           # ESLint 10 flat config (eslint.config.mjs)
npx tsc --noEmit       # type check with TypeScript 7
```

TypeScript runs side by side, as Microsoft recommends until TypeScript 7.1:
`typescript` is an alias for `@typescript/typescript6` (the 6.0 API, which
typescript-eslint and Next.js need), and `@typescript/native` is TypeScript 7,
which owns the `tsc` command. Once typescript-eslint supports 7.1, go back to a
plain `typescript` dependency.

## Rules

- The server listens on 127.0.0.1 only. Don't change the `-H 127.0.0.1` flags.
- Never read, print, or commit `.env.local`. It holds the Azure key. Use
  `.env.example` for the variable names.
- Anything that calls Azure speech synthesis spends the free quota. Ask
  before running it, and keep tests stubbed. The voice list call doesn't
  spend characters.
- Never log the user's text, the key, or Azure response bodies.
- Accessibility matters here (see `docs/accessibility/`). Use native controls,
  give labels that include their visible text, and announce changes through
  the form's `role="status"` region.
- Ask before committing or pushing.

## Branches

- `main`: the Edge-based app.
- `feature/pronunciation-controls`: the Azure prototype, with per-word
  pronunciation markers, a usage meter, the live voice list and voice samples.

## Decisions (December 2026)

- **Standard neural voices only.** `lib/voices.ts` keeps generally available,
  monolingual standard neural voices in English and Spanish. HD voices
  (Dragon HD, HD Omni, HD Flash, MAI-Voice) are left out because they aren't
  covered by the free tier and may ignore the pronunciation markup.
  Multilingual and preview voices are left out too. The voice menu says so.
- **Voice samples load directly from Microsoft.** The voice list's
  undocumented `PreviewUrl` becomes `Voice.sampleUrl`. Only
  `https://ai.azure.com/speechassetscache/ttsvoice/*.wav` links are kept.
  `components/voice-sample-button.tsx` plays them, which uses no quota.
  Proxying the clips through the server was considered and not chosen.
  A link to the Microsoft Voice Gallery sits under the voice menu.
- **Word emphasis was tested and rejected.** Azure's `<emphasis>` tag only
  works for en-US Guy, Davis and Jane. Stressing a word with `<prosody>`
  (pitch, rate, volume) didn't sound good enough to be worth building.
  Don't propose it again unless the owner asks.
