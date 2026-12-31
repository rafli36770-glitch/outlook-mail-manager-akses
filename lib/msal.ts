import { ConfidentialClientApplication } from "@azure/msal-node";

const clientId = process.env.MICROSOFT_CLIENT_ID;
const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
const authority = process.env.MICROSOFT_AUTHORITY || "https://login.microsoftonline.com/common";

if (!clientId || !clientSecret) {
  throw new Error("Missing MICROSOFT_CLIENT_ID or MICROSOFT_CLIENT_SECRET environment variables.");
}

export const msalClient = new ConfidentialClientApplication({
  auth: { clientId, clientSecret, authority },
});

export const redirectUri =
  process.env.MICROSOFT_REDIRECT_URI ||
  (process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback` : "http://localhost:3000/api/auth/callback");

export const loginScopes = ["openid", "profile", "email", "offline_access", "User.Read", "Mail.Read", "Mail.Send"];
