# Deployment and Hardening Guide

For instructional designers running the app on their own computer.

## Before the repository is distributed (maintainer checklist)

- [ ] Delete `.env.local` from the maintainer's copy. It holds unused Firebase settings and a service-account key. It is gitignored and was never committed, but it must not be copied along with the folder. If the key is real, revoke it in the Firebase console.
- [ ] Confirm `git status` is clean and `git log -p -- '.env*'` shows nothing.
- [ ] Add a `LICENSE` file after the GPL-3.0 question in the [security review](security-privacy-review.md) is settled.
- [ ] Distribute from a tagged commit, and record that commit in the ACR and the security review.
- [ ] Distribute as a git clone or a zip from the tag. Do not zip a working folder that contains `node_modules/` or `.next/`.

## Install

1. Install **Node.js** (current LTS) or **Bun** from the official site.
2. Get the project folder, then in a terminal inside it:
   ```bash
   bun install --frozen-lockfile      # or: npm ci   (use the lockfile you were given)
   bun run build
   ```
   `--frozen-lockfile` installs exactly the reviewed dependency versions.

## Run

**Always bind to localhost:**

```bash
bun run start            # already binds to 127.0.0.1 (see package.json)
```

Then open <http://127.0.0.1:3000>.

Why: Next.js listens on `0.0.0.0` by default, which makes the app reachable from other devices on your network. Verify with:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN     # the address should read 127.0.0.1:3000, not *:3000
```

Use the production build (`start`), not `bun dev`. The dev server includes extra tooling and endpoints.

Stop the app with `Ctrl+C` when you are finished. Do not leave it running unattended.

## Network

- The app needs outbound HTTPS/WebSocket access to `api.msedgeservices.com` and `speech.platform.bing.com`. If your network blocks these, speech generation fails with "Failed to generate speech."
- No inbound access is needed. Do not forward the port, tunnel it, or expose it through a firewall rule.
- On shared or lab computers, use a separate user account so cookies and downloads are not shared.

## Keeping it up to date

- Maintainer: run `bun audit` before each release and after any dependency change. Record the result in the [dependency audit](dependency-audit.md).
- Update Next.js promptly for security releases. Re-run the build, the accessibility scans, and the checks in the test log after an update.
- Users: pull new tagged releases from the maintainer. Do not run `bun update` yourself.

## Uninstall

Delete the project folder. Optionally clear the `localhost` cookies (`tts-language`, `tts-voice`) in your browser and delete downloaded MP3 files.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| "Failed to generate speech. Please try again." | No internet, blocked endpoint, or the Microsoft service changed or is unavailable |
| "Text is too long" | Limit is 5,000 characters per request. Split the script. |
| Port already in use | Choose another with `-p 3100`. |
| Page reachable from another computer | The server was started without `-H 127.0.0.1`. Stop it and restart. |
