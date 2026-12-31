# Outlook Mail Manager

Next.js app for connecting one Microsoft Outlook mailbox, reading folders, searching messages, and sending mail through Microsoft Graph.

## Required environment variables

Copy `.env.example` to `.env.local` and fill in:

- `MICROSOFT_CLIENT_ID`: Application (client) ID from Microsoft Entra app registration.
- `MICROSOFT_CLIENT_SECRET`: client secret **value** (not the secret ID).
- `MICROSOFT_AUTHORITY`: defaults to `https://login.microsoftonline.com/common`.
- `MICROSOFT_REDIRECT_URI`: must exactly match the Redirect URI configured in Entra, e.g. `http://localhost:3000/api/auth/callback/microsoft` (the `/microsoft` suffix is required by this app).
- `NEXT_PUBLIC_APP_URL`: app origin.
- `SESSION_SECRET`: random secret with at least 32 characters.

In Microsoft Entra, add a **Web** platform redirect URI matching `MICROSOFT_REDIRECT_URI` and grant delegated Microsoft Graph permissions: `User.Read`, `Mail.Read`, and `Mail.Send`. The app must be configured for the Microsoft account types you intend to allow.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. For GitHub Codespaces, set `NEXT_PUBLIC_APP_URL` to the public forwarded port origin and `MICROSOFT_REDIRECT_URI` to that origin plus `/api/auth/callback/microsoft`. Register that exact URI under the **Web** platform in Microsoft Entra.

## Features

- Microsoft authorization-code login with state validation.
- Encrypted, HTTP-only session cookie.
- Inbox, Sent Items, Drafts, and Archive listing via Microsoft Graph.
- Client-side message search.
- Send mail through Microsoft Graph.

## Important limitations

This starter currently supports **one connected mailbox per browser session**. The encrypted cookie session stores the current access token and expires with it; reconnect when the Microsoft access token expires. For production multi-account use, move token storage to a persistent encrypted server-side database and implement refresh-token/cache handling. Do not commit `.env.local` or any client secret. If a secret value has been pasted into chat, logs, or source control, rotate it in Microsoft Entra and use the replacement only in the Codespaces environment/secrets settings.
