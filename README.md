# Mail Akses — Outlook Manager

Next.js app for an authorized team to connect Outlook mailboxes, search shared messages, read them, and copy message contents. Admins can copy mailbox addresses. Guests can only search/read/copy message contents after entering the shared team access code.

## Required environment variables

Set these in **Vercel → Project → Settings → Environment Variables** (Preview first):

- `DATABASE_URL`: Neon pooled connection string for the isolated development branch.
- `MICROSOFT_CLIENT_ID`: Application (client) ID from Microsoft Entra.
- `MICROSOFT_CLIENT_SECRET`: A newly created client secret. Do not reuse a secret previously pasted into chat.
- `MICROSOFT_AUTHORITY`: `https://login.microsoftonline.com/common` for supported personal/work accounts, or the tenant authority selected for the app.
- `MICROSOFT_REDIRECT_URI`: exact callback URL `https://YOUR-VERCEL-DOMAIN/api/microsoft/callback`.
- `SESSION_SECRET`: long random secret (32+ bytes).
- `TOKEN_ENCRYPTION_KEY`: base64 encoding of exactly 32 random bytes (AES-256-GCM).
- `ADMIN_PASSWORD`: strong password used by the Admin page.
- `GUEST_ACCESS_KEY`: shared access code distributed only to authorized team members.

Generate secrets locally with Node.js:
```bash
node -e "const c=require('crypto'); console.log('SESSION_SECRET='+c.randomBytes(48).toString('base64url')); console.log('TOKEN_ENCRYPTION_KEY='+c.randomBytes(32).toString('base64'))"
```
Create a separate strong `ADMIN_PASSWORD` and `GUEST_ACCESS_KEY`. Never commit actual values to Git.

## Microsoft Entra setup

1. Register an app in Microsoft Entra ID.
2. Add a **Web** redirect URI matching `MICROSOFT_REDIRECT_URI` exactly.
3. Configure account types appropriate for the mailboxes being connected.
4. Add delegated Microsoft Graph permissions: `User.Read` and `Mail.Read`.
5. Create a fresh client secret and place it only in Vercel environment variables.
6. Admin signs in and authorizes each mailbox. Only connect mailboxes the organization owns or is authorized to administer.

## Database

The app uses the existing `User`, `Session`, and `MailAccount` tables on the isolated Neon development branch. The app encrypts the MSAL token cache with AES-256-GCM before storing it in `MailAccount.tokenCache`. Do not point Preview at production mailbox data.

Use the Neon pooled connection string for Vercel runtime. Do not put a database URL in client-side variables.

## Routes

- `/api/admin/login`, `/api/admin/session`, `/api/admin/logout`
- `/api/admin/connect` and `/api/microsoft/callback`
- `/api/admin/accounts`, `/api/admin/accounts/:id`, `/api/admin/inbox`
- `/api/guest/access`, `/api/guest/session`
- `/api/mail/search`

Guest search requires the shared `GUEST_ACCESS_KEY`. This keeps mailbox contents and verification messages from being exposed to anyone who merely discovers the site URL.

## Current scope / limitations

- Search is performed on-demand across connected mailboxes through Microsoft Graph.
- OTP status is a heuristic based on recent messages from Meta/Facebook or verification/security-code subjects. It is not proof that a code was used; inspect the message before acting.
- Random selection excludes mailboxes where the heuristic detects a recent OTP.
- No email is sent, deleted, or modified.
- Preview must be tested before promoting to Production.


CI validation branch: temporary change to trigger the pull-request build check.
