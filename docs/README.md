# Documentation Index

Prepared for institutional review before distributing this tool to the instructional design team.

| Document | Audience | Purpose |
|---|---|---|
| [accessibility/ACR-VPAT-2.5-WCAG-2.2.md](accessibility/ACR-VPAT-2.5-WCAG-2.2.md) | Accessibility office | VPAT 2.5 conformance report against WCAG 2.2 A/AA |
| [accessibility/test-log.md](accessibility/test-log.md) | Accessibility office, testers | Evidence behind the ACR, plus the manual test script still to complete |
| [accessibility/known-issues-and-roadmap.md](accessibility/known-issues-and-roadmap.md) | Maintainers | Open issues and plans |
| [security/security-privacy-review.md](security/security-privacy-review.md) | Information security, legal | System description, data flow, threat model, findings, licensing |
| [security/data-handling-statement.md](security/data-handling-statement.md) | Everyone, including end users | What data leaves the computer, and what not to enter |
| [security/dependency-audit.md](security/dependency-audit.md) | Information security | Vulnerability audit, licenses, update policy |
| [security/dependency-inventory.json](security/dependency-inventory.json) | Information security | Machine-readable runtime package list |
| [security/deployment-hardening.md](security/deployment-hardening.md) | End users, maintainers | Install, run, and uninstall safely |

## Before submitting

1. Fill in the `TODO` fields (evaluator, contact, commit hash) in the ACR and the security review.
2. Complete the remaining manual tests (M-5, M-7, M-8, M-9) and the VoiceOver tester details in the [test log](accessibility/test-log.md), and update the ACR if any result changes a rating.
3. Delete `.env.local` (see [hardening guide](security/deployment-hardening.md)).
4. Get legal and security decisions on the open items listed in the security review (section 8).

## Exporting to PDF or Word

Requires [pandoc](https://pandoc.org). From the repository root:

```bash
pandoc docs/accessibility/ACR-VPAT-2.5-WCAG-2.2.md -o ACR.docx
pandoc docs/security/security-privacy-review.md -o security-review.docx
```

The data-flow diagram is written in Mermaid. Pandoc does not render it. Render it with a Mermaid-aware viewer (GitHub, VS Code) and paste an image into the exported file.

## Keeping this current

Re-run the evidence whenever the UI, dependencies, or Next.js version change:

```bash
bun audit
bun run build && bun run start &
# accessibility: see "How to reproduce" in accessibility/test-log.md
```

Record the commit that was evaluated in each document.
