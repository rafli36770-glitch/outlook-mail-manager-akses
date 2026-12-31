import { auth } from "@/lib/auth/server";

export async function getAdminSession() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase();
  const expected = process.env.ADMIN_EMAIL?.toLowerCase();
  if (!data?.user || data.user.emailVerified !== true || !expected || email !== expected) return null;
  return data;
}
