# Azure Speech prototype

This branch (`prototype/azure-speech`) replaces the unofficial Microsoft Edge connection with Microsoft's **documented Azure AI Speech REST API**. The user interface, the 26 voices, the preview, and the download are unchanged. It exists to demonstrate the product and its voice quality on Azure's **free tier**. It is a prototype, not a production setup.

## What differs from `main`

| | `main` | This branch |
|---|---|---|
| Voice service | Microsoft Edge "Read Aloud" service, via the unofficial `@andresaya/edge-tts` library | Azure AI Speech, via its documented REST API (`lib/azure-speech.ts`) |
| Authentication | None (imitates the Edge browser) | Your own Azure subscription key, kept on the server in `.env.local` |
| Contract and terms | None | Azure's terms for your account |
| GPL-3.0 library | Yes (`@andresaya/edge-tts`) | **Removed.** The only GPL-licensed runtime package is gone. No library replaces it. |
| Does Microsoft keep the text? | Unknown | Microsoft documents that the real-time synthesis API [does not store input text or generated audio](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/text-to-speech/data-privacy-security) |
| Cost | $0 | $0 on the Free tier, within its limits (below) |

The text you enter is still **sent to Microsoft's cloud**. Use only non-sensitive sample scripts, particularly on a personal Azure account.

## Setup

1. **Create a Speech resource.** In the [Azure portal](https://portal.azure.com), create a resource and search for "Speech" (Microsoft has renamed this service several times). Choose the **Free (F0)** pricing tier and a region. A new Azure account may ask for a payment card at sign-up. Check before you start.
2. **Copy the key and region.** On the resource's *Keys and Endpoint* page, copy **Key 1** and the **region** id (for example `eastus`).
3. **Create `.env.local`** in the project folder, using `.env.example` as the template:
   ```
   AZURE_SPEECH_KEY=<your key>
   AZURE_SPEECH_REGION=<your region id>
   ```
   If you have an older `.env.local` with other values (for example unused Firebase settings), delete it first.
4. **Run the production build:**
   ```bash
   bun install --frozen-lockfile
   bun run build
   bun run start        # http://127.0.0.1:3000
   ```
   Restart the server after changing `.env.local`.

### Protecting the key

- The key lives only in `.env.local`, which git ignores. It is read on the server and is never sent to the browser (verified: the built browser files contain no reference to it).
- Never paste the key into chat, tickets, screenshots, or commits. If it is exposed, use *Regenerate key* on the *Keys and Endpoint* page.
- Anyone with the key can use, and be billed against, your resource.

## Free-tier limits

From Microsoft's pricing and quota pages (retrieved 2026-12-16). Confirm them on the live pages, because they change.

| Limit | Free (F0) |
|---|---|
| Neural text to speech | 0.5 million characters per month (another Microsoft page lists a different figure, so confirm) |
| Concurrent requests | 1 (the app disables the button while a request runs) |
| Rate | 20 transactions per 60 seconds, not adjustable |
| At the monthly cap | The service stops (HTTP 429) until the next month. The app shows "the free monthly quota has been reached". |
| Audio per request | Up to 10 minutes. The app's 5,000-character limit stays within this. |

Standard neural voices are the ones this prototype uses. HD voices are priced separately and are not used here.

## What the app does with errors

| Situation | Message shown | Logged on the server |
|---|---|---|
| No key or region configured | "The speech service is not configured." | The names of the missing settings only |
| Key rejected (HTTP 401 or 403) | "...not configured correctly. Please contact the administrator." | The status code |
| Quota or rate limit (HTTP 429) | "...busy or the free monthly quota has been reached." | The status code |
| Timeout (30 s) or other failure | "...took too long" or "Failed to generate speech" | The error type |

The text you entered, the key, and the service's response body are never logged or shown.

## Tests that were run

- Offline checks with a mocked service (32 checks): the text is XML-escaped before it goes into the SSML request, invalid control characters are dropped, the language comes from the voice name, status codes map to the messages above, a bad region is rejected before any network call, errors and logs never contain the key or the text, and the existing length and voice validation still runs first.
- Type-check, production build, and `bun audit`. No known vulnerabilities (464 packages).
- The browser files contain no reference to the key, the setting names, or the Azure host.
- With no key configured, the page shows the "not configured" message and no preview.
- **Not run by the assistant:** a live generation against your Azure resource. See the checks below.

## Your live checks (after the key is set)

1. Generate a short English sample. The preview should play, and Download MP3 should give a valid file.
2. Generate a non-English sample (for example French or Japanese) with its matching voice.
3. Confirm the only outbound connection from the server is to `<region>.tts.speech.microsoft.com`: while generating, run `lsof -nP -a -iTCP -sTCP:ESTABLISHED -c node | grep -v 127.0.0.1`.
4. Note the time from clicking Generate to the preview appearing.

## If this approach were adopted

The other documents in `docs/` describe `main` and would need to be revised:

- **Security and privacy review:** the data flow (endpoint and authentication), threat T1 (data disclosure; now a documented service), T2 (no SLA; Azure has terms), T10 (GPL), and the new secret (the key) with its handling.
- **Data handling statement:** the service name and the retention wording.
- **Dependency audit and inventory:** `@andresaya/edge-tts`, `ws`, and `commander` are gone. Re-run the audit and regenerate the inventory.
- **Hardening guide:** add key handling and a budget alert (Azure Cost Management).
- **Accessibility report:** no interface change, so the existing results apply. Re-run the scripts in `docs/accessibility/scripts/` to confirm.
- **Production use needs a paid (S0) resource**, a budget alert, and the institution's own Azure subscription.
