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

## Deploy to Vercel

1. Import this GitHub repository in Vercel and select the `fresh-workspace` branch for the first deployment (or merge it into your production branch first).
2. Keep the framework preset as **Next.js**. The default build command (`next build`) and output settings are sufficient; do not set a custom output directory.
3. In **Project Settings → Environment Variables**, add these variables for the deployment environments you will use:
   - `MICROSOFT_CLIENT_ID`: Microsoft Entra Application (client) ID.
   - `MICROSOFT_CLIENT_SECRET`: a newly created client-secret **value**. Never commit it or paste it into chat.
   - `MICROSOFT_AUTHORITY`: `https://login.microsoftonline.com/common`.
   - `NEXT_PUBLIC_APP_URL`: the deployed Vercel origin, for example `https://your-project.vercel.app` (no trailing slash).
   - `MICROSOFT_REDIRECT_URI`: `https://your-project.vercel.app/api/auth/callback/microsoft`.
   - `SESSION_SECRET`: a unique random string of at least 32 characters.
4. In Microsoft Entra → App registrations → your app → Authentication → **Web**, add the exact Vercel callback URL from step 3 as a Redirect URI. Keep the existing Codespaces URI only if you still use that environment.
5. Redeploy after adding or changing environment variables. Vercel Preview and Production deployments can have different domains, so register each callback URL you actually use in Entra and set matching environment variables for that environment.

The app uses the Node.js runtime for the Microsoft OAuth callback and encrypted session handling. Do not deploy it to the Edge runtime.

## Features

- Microsoft authorization-code login with state validation.
- Encrypted, HTTP-only session cookie.
- Inbox, Sent Items, Drafts, and Archive listing via Microsoft Graph.
- Client-side message search.
- Send mail through Microsoft Graph.

## Important limitations

This starter currently supports **one connected mailbox per browser session**. The encrypted cookie session stores the current access token and expires with it; reconnect when the Microsoft access token expires. For production multi-account use, move token storage to a persistent encrypted server-side database and implement refresh-token/cache handling. Do not commit `.env.local` or any client secret. If a secret value has been pasted into chat, logs, or source control, rotate it in Microsoft Entra and use the replacement only in the Codespaces environment/secrets settings.
