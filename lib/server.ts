import "server-only";
import crypto from "node:crypto";
import { Pool } from "pg";
import { ConfidentialClientApplication, type Configuration } from "@azure/msal-node";
import { cookies } from "next/headers";

let pool: Pool | undefined;
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur di Vercel.");
  if (!pool) pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: true }, max: 3 });
  return pool;
}
export function msal() {
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  const authority = process.env.MICROSOFT_AUTHORITY || "https://login.microsoftonline.com/common";
  if (!clientId || !clientSecret) throw new Error("MICROSOFT_CLIENT_ID dan MICROSOFT_CLIENT_SECRET belum diatur.");
  const config: Configuration = { auth: { clientId, clientSecret, authority } };
  return new ConfidentialClientApplication(config);
}
export function encrypt(value: string) {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("TOKEN_ENCRYPTION_KEY belum diatur.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY harus berupa base64 dari 32 byte.");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map(v => v.toString("base64")).join(".");
}
export function decrypt(value: string) {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("TOKEN_ENCRYPTION_KEY belum diatur.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY harus berupa base64 dari 32 byte.");
  const [iv, tag, data] = value.split(".").map(v => Buffer.from(v, "base64"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
function sign(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET belum diatur.");
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}
export function makeSession(role: "admin" | "guest" = "admin") {
  const payload = Buffer.from(JSON.stringify({ role, exp: Date.now() + 7 * 86400000 })).toString("base64url");
  return payload + "." + sign(payload);
}
export function validSession(value?: string, role: "admin" | "guest" = "admin") {
  if (!value) return false;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return false;
  const actual = Buffer.from(signature); const expected = Buffer.from(sign(payload));
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return false;
  try { const data = JSON.parse(Buffer.from(payload, "base64url").toString()); return data.role === role && data.exp > Date.now(); } catch { return false; }
}
export async function isAdmin() {
  const jar = await cookies();
  return validSession(jar.get("mail_admin")?.value, "admin");
}
export async function isGuest() {
  const jar = await cookies();
  return validSession(jar.get("mail_guest")?.value, "guest");
}
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("UNAUTHORIZED");
}
export async function getOwnerId() {
  const client = await db().connect();
  try {
    await client.query(`INSERT INTO "User" ("id", "ownerKey") VALUES ('mail-akses-owner', 'mail-akses-owner') ON CONFLICT ("id") DO NOTHING`);
    return "mail-akses-owner";
  } finally { client.release(); }
}
export async function tokenForAccount(account: { id: string; tokenCache: string; homeAccountId: string }) {
  const app = msal();
  const cache = app.getTokenCache();
  await cache.deserialize(decrypt(account.tokenCache));
  const msalAccount = await cache.getAccountByHomeId(account.homeAccountId);
  if (!msalAccount) throw new Error("Akun Microsoft perlu dihubungkan ulang.");
  const result = await app.acquireTokenSilent({ account: msalAccount, scopes: ["User.Read", "Mail.Read"] });
  const updated = await cache.serialize();
  await db().query('UPDATE "MailAccount" SET "tokenCache"=$1, "lastSyncedAt"=NOW(), "status"=$2 WHERE "id"=$3', [encrypt(updated), "CONNECTED", account.id]);
  return result.accessToken;
}
export async function graphMessages(account: { id: string; tokenCache: string; homeAccountId: string }, query?: string) {
  const accessToken = await tokenForAccount(account);
  const params = new URLSearchParams({ "$top": "30", "$select": "id,subject,from,receivedDateTime,body,bodyPreview" });
  if (query?.trim()) params.set("$search", `"${query.trim().replace(/["\\]/g, " ")}"`);
  const response = await fetch(`https://graph.microsoft.com/v1.0/me/messages?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}`, ConsistencyLevel: "eventual" }, cache: "no-store"
  });
  if (!response.ok) throw new Error(`Microsoft Graph gagal (${response.status}).`);
  const json = await response.json();
  return (json.value || []).map((m: any) => ({
    id: m.id, accountId: account.id, sender: m.from?.emailAddress?.address || "",
    senderName: m.from?.emailAddress?.name || "", subject: m.subject || "(Tanpa subjek)",
    received: m.receivedDateTime || "", body: (m.body?.content || m.bodyPreview || "").replace(/<\/p>/gi, String.fromCharCode(10)).replace(/<br\s*\/?>/gi, String.fromCharCode(10)).replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">"),
    contentType: m.body?.contentType || "text"
  }));
}
export function safeError(error: unknown) {
  return error instanceof Error ? error.message : "Terjadi kesalahan server.";
}
