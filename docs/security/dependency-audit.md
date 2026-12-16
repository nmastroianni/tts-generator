# Dependency Audit

**Date:** 2026-12-16 · **Lockfile:** `bun.lock` · **Tool:** `bun audit` (Bun 1.4.5)

## Result

```
bun audit v1.4.5
No vulnerabilities found (checked 501 packages)
```

501 packages are in the full tree (including development tools). 74 are runtime (production) dependencies, listed with their versions and licenses in [`dependency-inventory.json`](dependency-inventory.json).

## Direct dependencies

| Package | Version range | Purpose | Notes |
|---|---|---|---|
| `next`, `react`, `react-dom` | 16.5.0, 19.3.1 | Framework | Pinned exactly (`next`, `react`) |
| `@andresaya/edge-tts` | ^1.9.1 | Calls Microsoft's TTS service | **GPL-3.0-only. Unofficial. Handles user text.** Depends on `ws` and `commander`. |
| `react-hook-form`, `@hookform/resolvers`, `zod` | ^7, ^7, ^4 | Form and validation | |
| `@radix-ui/*`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` | | UI components and styling | |
| `js-cookie` | ^3.0.8 | Preference cookies | |

Development-only (not shipped in the production runtime): `typescript`, `eslint`, `tailwindcss`, `@types/*`.

## License summary (74 runtime packages)

| License | Count |
|---|---|
| MIT | 60 |
| Apache-2.0 | 6 |
| ISC | 3 |
| GPL-3.0-only | 1 (`@andresaya/edge-tts`) |
| LGPL-3.0-or-later | 1 (`@img/sharp-libvips-darwin-arm64`, optional native image library) |
| BSD-3-Clause, 0BSD, CC-BY-4.0 | 1 each |

## Source review of `@andresaya/edge-tts` 1.9.1

| Check | Result |
|---|---|
| Network endpoints | `wss://api.msedgeservices.com/...`, `speech.platform.bing.com/consumer/speech/synthesize/readaloud` (and `/voices/list`) |
| Impersonation | Hard-coded client token, spoofed Edge `User-Agent`, Chrome-extension `Origin` |
| Process execution (`child_process`, `exec`, `spawn`, `eval`) | None found |
| File writes | Only in optional `toFile` and metadata methods, which the app does not call |
| Install scripts | None declared in its `package.json` |
| Transitive dependencies | `ws` (MIT), `commander` (MIT) |

This was a targeted grep-and-read review, not a full audit. The network behavior was also observed live: see "Observed network behavior" in the [security review](security-privacy-review.md#4-data-flow-and-privacy-findings).

## Concerns for the institution

1. **Licensing.** GPL-3.0-only, see the [security review](security-privacy-review.md#7-licensing-note).
2. **Maintenance.** A single-maintainer package that tracks an undocumented Microsoft service. It may break without notice.
3. **Toolchain.** ESLint is currently broken: `typescript-eslint` rejects TypeScript 7.0. Static analysis through lint is therefore not available until the versions are aligned.
4. **Very new versions.** The project uses recent major versions (Next 16, React 19, Zod 4, TypeScript 7). Expect more frequent breaking changes and re-testing.

## Policy

| Item | Policy |
|---|---|
| Install | `bun install --frozen-lockfile` |
| Audit | `bun audit` before every release. Re-run monthly while the tool is in use. |
| Updates | Security patches for `next`, `react`, `ws`, and `@andresaya/edge-tts` within 30 days. Other updates quarterly. |
| After updates | Rebuild, re-run the accessibility scans and the localhost-binding check, update this document and the SBOM. |
| Additions | New dependencies need a license check and an entry here. |

## SBOM

A CycloneDX SBOM was not generated: the tool that produces one (`@cyclonedx/cyclonedx-npm`) must be downloaded and run, and that step was not approved during this evaluation. [`dependency-inventory.json`](dependency-inventory.json) lists the same runtime packages, versions, and licenses. To produce a CycloneDX file after you have approved the tool:

```bash
npx @cyclonedx/cyclonedx-npm --omit dev --output-format JSON --output-file docs/security/sbom.cdx.json
```
