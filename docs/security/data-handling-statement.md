# Data Handling Statement

**Product:** Text to Speech Generator · **Date:** 2026-12-16

## In one paragraph

The app runs on your own computer, but it does **not** convert speech on your computer. When you click *Generate Speech*, the text you typed is sent over an encrypted connection to a Microsoft online text-to-speech service, which returns an MP3. The app does not save your text, but Microsoft receives it. Only enter text you would be comfortable sending to a public cloud service.

## What goes where

| Data | Sent off your computer? | Stored where | How long |
|---|---|---|---|
| Text you type | **Yes**, to Microsoft (`api.msedgeservices.com`, `speech.platform.bing.com`) | Not stored by the app. Held in memory while the request runs. | Until the request finishes. Microsoft's retention is unknown. |
| Voice you select | Yes, with the text | Cookie `tts-voice` in your browser | 365 days |
| Language you select | No | Cookie `tts-language` in your browser | 365 days |
| Generated MP3 | Received from Microsoft | Held in your browser's memory so you can preview it. Saved to your Downloads folder, as `speech-<timestamp>.mp3`, **only if you choose Download MP3**. | Memory: until you edit the text, generate again, or close the page. File: until you delete it |
| Your IP address | Yes, as with any internet request | Not stored by the app | Microsoft's retention is unknown |

The app has no accounts, analytics, advertising, or crash reporting, and it keeps no log of what you type.

## Do not enter

- Student names, grades, IDs, or any education record (FERPA)
- Health or counseling information
- Assessment answer keys or unreleased exam content
- Passwords, keys, or confidential institutional data
- Anything covered by a research agreement or data use agreement

Normal course narration, public-facing content, and draft scripts without personal data are the intended use.

## Removing your data

- Delete downloaded MP3 files.
- Clear the site's cookies for `localhost` in your browser.
- Uninstall: delete the project folder. Nothing else is installed system-wide, except the Node.js or Bun runtime you installed to run it.

## For the institution

This document describes technical behavior. It is not a legal assessment of Microsoft's terms for this endpoint. See section 4 and section 7 of the [security and privacy review](security-privacy-review.md).
