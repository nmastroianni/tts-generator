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
| Voices and languages | Fixed list of 26 voices in 11 languages | Pulled live from Azure for your region: every standard neural English and Spanish voice (see below) |
| Cost | $0 | $0 on the Free tier, within its limits (below) |

The text you enter is still **sent to Microsoft's cloud**. Use only non-sensitive sample scripts, particularly on a personal Azure account.

## Setup

Portal menu names change often. Where a label below differs on your screen, look for the closest match. These steps were written from Microsoft's public pages, not performed in your portal.

### 1. Get an Azure account

| Route | Needs | Notes |
|---|---|---|
| **Azure free account** (suggested for the prototype) | A Microsoft or GitHub account, a phone number, and a **non-prepaid** credit or debit card | The card is for identity checks. Expect a temporary authorization hold, not a charge. Prepaid and virtual cards are usually refused. You get a USD 200 credit for 30 days, some services free for 12 months, and some always free. One free account per person. |
| **Azure for Students** | A school email address | No card needed, but the subscription is often limited to a few regions and may block the free Speech tier (error `RequestDisallowedByAzure`). |
| **Your institution's subscription** | Access granted by IT | The right home for anything beyond a prototype. Ask IT before using it. |

Start at [azure.microsoft.com/free](https://azure.microsoft.com/free). When the trial ends, the account stays free unless you upgrade it to pay-as-you-go. Do not upgrade for this prototype.

### 2. Create a free Speech resource

1. Sign in at [portal.azure.com](https://portal.azure.com).
2. Choose **Create a resource**, search for **Speech**, and pick the Speech service (Microsoft has renamed it several times, for example "Foundry resource for Speech"). Choose **Create**.
3. Fill in the form:
   - **Subscription:** the one from step 1.
   - **Resource group:** **Create new**, for example `tts-prototype`. A separate group makes cleanup easy.
   - **Region:** one near you, for example `East US`. Remember it, because the key only works in this region.
   - **Name:** any unique name.
   - **Pricing tier:** **Free (F0)**.
4. Choose **Review + create**, then **Create**, then **Go to resource**.

If Free (F0) is missing or disabled, you probably already have a free Speech resource in that region (only one is allowed per region per subscription). Pick another region or reuse the existing one.

### 3. Copy the key and region

1. On the resource, open **Keys and Endpoint** (under Resource Management).
2. Copy **Key 1**.
3. Note the **Location/Region**. The app needs the lowercase id with no spaces: `East US` becomes `eastus`, `West US 2` becomes `westus2`.

The app does not use the endpoint address.

### 4. Configure and run

1. Delete any old `.env.local` in the project folder (it may hold unused values from earlier versions).
2. Copy `.env.example` to `.env.local` and fill it in yourself:
   ```
   AZURE_SPEECH_KEY=<Key 1>
   AZURE_SPEECH_REGION=<region id, for example eastus>
   ```
3. Build and start:
   ```bash
   bun install --frozen-lockfile
   bun run build
   bun run start        # http://127.0.0.1:3000
   ```
   Restart the server after any change to `.env.local`.
4. Run `bun run check-presets`. Every preset should print PASS.

### 5. Keep costs at zero

- Stay on the **Free (F0)** tier. At the monthly cap the service stops (HTTP 429) instead of billing.
- Optional: in the portal, open **Cost Management > Budgets** and add a budget with an email alert.
- Use only non-sensitive sample text, because the text goes to Microsoft.
- When you are finished, delete the resource group to remove everything.

### If something goes wrong

| Symptom | Likely cause and fix |
|---|---|
| Free (F0) not offered | You already have an F0 Speech resource in that region, or a Student policy blocks it. Try another region. |
| "not configured" in the app | `.env.local` is missing, misnamed, or the server was not restarted. |
| "not configured correctly" (401 or 403) | Wrong key, or the region does not match the resource. Re-copy Key 1 and the region id. |
| "busy or quota reached" (429) | More than 20 requests a minute, or the monthly allowance is used. Wait, or try next month. |
| Card refused at sign-up | Prepaid or virtual cards are usually not accepted. Use a regular credit or debit card. |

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
5. Run `bun run check-presets`. Every preset should print PASS.
6. Open the language and voice lists. Confirm the counts look right and that there is no "built-in voice list" note. Try a voice from a locale that was not in the old list (for example en-IN or es-AR).
7. Generate a short sample and confirm the usage figure rises by about the number of characters. After a while, compare it with the Azure portal's Metrics page. Restart the server and confirm the figure survives.
8. Preview both senses of "content" in the dialog. Do they sound different?

## Voices and languages

The language and voice lists are fetched from Azure (`GET .../cognitiveservices/voices/list` for your resource's region) when the page loads, by `lib/voices.ts`.

- **Scope:** English and Spanish locales only (about 36 at the time of testing, such as en-IN, en-CA, es-AR, es-US). To widen it, add a prefix to `LANGUAGE_PREFIXES` in `lib/voices.ts`.
- **Standard neural voices only.** HD and multilingual voices and deprecated voices are left out, because some HD voices do not accept the `<phoneme>` markup that the pronunciation fixes use.
- **Cached for 24 hours** in the server's memory, so the list is requested at most once a day, not on every page load. Restart the server to refresh it sooner.
- **Fallback:** if the list cannot be loaded (no key, network error, HTTP 401 or 429, an unusable response), the page shows a built-in list of 14 voices in 5 locales and a short note under the voice field. The app tries again after 5 minutes.
- **Validation:** every voice name and locale from Azure is checked against a strict pattern before use, and the server only accepts a voice that is in the list the page offers.
- **Listening tests:** the list can change between sessions. Record the exact voice name (for example `en-US-AriaNeural`) in the scoring sheet.
- **Accessibility:** the voice list is now longer (about 29 voices for en-US). Re-check the selects with VoiceOver and Voice Control (manual tests M-1 and M-8).

## Usage estimate

Under the Generate button, the page shows "Usage this month (estimate)": the characters sent to Azure this calendar month (UTC), the allowance, and a percentage. It warns in text at 90% and when the estimate passes the allowance, and announces to screen readers only when one of those thresholds is crossed. It never blocks generation. Azure itself stops the service at the cap, and the app explains that error.

- **What is counted:** the text sent for each **successful** request, including pronunciation markup and previews. The `<speak>` and `<voice>` wrapper is left out, as Azure does not bill it. Failed requests are not counted.
- **Where it is stored:** `.data/usage.json` in the project folder (git ignores it). It holds only a month and a number, for example `{"version":1,"months":{"2026-12":12345}}`, for the last 12 months. No text, voice names, or keys. Delete the file to reset the count.
- **The allowance:** 500,000 by default. Set `AZURE_MONTHLY_CHAR_LIMIT` in `.env.local` if your tier differs. An invalid value falls back to the default.
- **It is an estimate.** It sees only what this app on this computer sent. Other installs, other tools using the same key, and tests in the Azure portal are invisible to it. Azure's billing month may not match the calendar month, and Azure may count characters slightly differently (for example escaped symbols). Azure's real usage cannot be read with the Speech key alone. For the exact figure, use the resource's **Metrics** page in the Azure portal.
- **If the file cannot be saved** (read-only folder), speech still works and the count simply does not grow. Two app instances writing at once can lose a few characters.
- **For adoption:** the data handling statement needs a line about this local file.

## Pronunciation controls

Designers can correct a word the voice gets wrong, for example "content" (CON-tent, the noun, or con-TENT, the adjective).

**How to use it**

1. Select the word in the text box and choose **Adjust pronunciation**.
2. In the dialog, pick a ready-made choice (English heteronyms such as content, read, lead, live, record, wind), a saved pronunciation, or **Custom**.
3. Custom takes a plain respelling ("kun-tent") or, under **Advanced: IPA**, IPA symbols ("kənˈtɛnt"). If IPA is filled in, it is used.
4. **Preview** speaks the sentence around the word with the fix applied. **Apply** writes the fix into the text. Tick **Remember this pronunciation** to keep it in the saved list.
5. Fixes appear in the list "Pronunciation fixes in this script", where each one can be edited or removed.

**What gets written in the text:** `[[content|ipa: ˈkɑːn.tɛnt]]` or `[[content|say: kun-tent]]`. Experts can type these directly. A marker that is malformed is read aloud as plain text.

**Limits:** word up to 60 characters, respelling up to 60, IPA up to 80, at most 200 fixes per script, preview sentence up to 300 characters. Markers count toward the 5,000-character limit.

**Behind the scenes:** IPA becomes SSML `<phoneme alphabet="ipa">`, a respelling becomes `<sub alias>`. Everything is escaped before it goes into the request. Azure returns HTTP 400 for IPA it does not recognise, and the app then tells the user to check the IPA or try a respelling.

**Things to know**

- A fix is only as good as the IPA or respelling given. Respellings are the least predictable. Always use Preview.
- The ready-made IPA values are starting points. They have not been confirmed by ear. Run `bun run check-presets` (uses your key) to confirm Azure accepts each one, then listen to each with Preview and correct `lib/pronunciation-presets.ts` where needed.
- Each preview is a request to Azure. On the free tier that is 20 per minute and one at a time, and it uses the monthly allowance.
- Some Azure HD voices do not support `<phoneme>`. This app uses standard neural voices.
- Saved pronunciations are kept in this browser's `localStorage` (key `tts-saved-pronunciations`), as word, kind and value only. They can be exported to and imported from a JSON file, and an import is validated entry by entry.
- Not included: a dictionary that applies a fix to every occurrence automatically, pauses, pace and pitch, and presets for other languages.

**Tests run:** 41 offline checks (`bun run test`) covering marker parsing, hostile markers, validators, SSML shape and injection, the HTTP 400 message, and the request limits. A browser run (22 checks, no key needed) covered the dialog, apply, edit, remove, export and import, rejection of a bad import, Escape and focus return, and the friendly "not configured" preview error. axe reported 0 violations with the dialog open and at 320 px.

## If this approach were adopted

The other documents in `docs/` describe `main` and would need to be revised:

- **Security and privacy review:** the data flow (endpoint and authentication), threat T1 (data disclosure; now a documented service), T2 (no SLA; Azure has terms), T10 (GPL), and the new secret (the key) with its handling.
- **Data handling statement:** the service name and the retention wording.
- **Dependency audit and inventory:** `@andresaya/edge-tts`, `ws`, and `commander` are gone. Re-run the audit and regenerate the inventory.
- **Hardening guide:** add key handling and a budget alert (Azure Cost Management).
- **Accessibility report:** the pronunciation dialog and lists are new interface. The existing results do not cover them. Re-run the scripts in `docs/accessibility/scripts/`, and add manual tests: VoiceOver through the dialog (select a word, open, choose a preset, preview, apply), and Voice Control saying "Click Adjust pronunciation".
- **Data handling statement:** add the `localStorage` entry for saved pronunciations.
- **Production use needs a paid (S0) resource**, a budget alert, and the institution's own Azure subscription.
