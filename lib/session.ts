import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export type MailSession = {
  oauthState?: string;
  accessToken?: string;
  expiresAt?: number;
  email?: string;
  name?: string;
};

export async function getMailSession() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters.");
  }
  const options: SessionOptions = {
    cookieName: "outlook_manager_session",
    password,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    },
  };
  return getIronSession<MailSession>(await cookies(), options);
}
