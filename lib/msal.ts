import { ConfidentialClientApplication } from "@azure/msal-node";

export function getMsalClient() {
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Missing MICROSOFT_CLIENT_ID or MICROSOFT_CLIENT_SECRET.");
  const authority = process.env.MICROSOFT_AUTHORITY || "https://login.microsoftonline.com/common";
  return new ConfidentialClientApplication({ auth: { clientId, clientSecret, authority } });
}

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\\/+$/, "");
export const redirectUri =
  process.env.MICROSOFT_REDIRECT_URI ||
  `${appUrl}/api/auth/callback/microsoft`;

export const loginScopes = ["openid", "profile", "email", "offline_access", "User.Read", "Mail.Read", "Mail.Send"];
