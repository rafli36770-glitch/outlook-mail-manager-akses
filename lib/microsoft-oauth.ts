export function getMicrosoftRedirectUri(requestUrl: string) {
  const fallback = new URL("/api/microsoft/callback", requestUrl).toString();
  const redirect = new URL(process.env.MICROSOFT_REDIRECT_URI || fallback);

  if (
    redirect.pathname !== "/api/microsoft/callback" ||
    redirect.search ||
    redirect.hash ||
    redirect.username ||
    redirect.password ||
    (redirect.protocol !== "https:" && redirect.hostname !== "localhost")
  ) {
    throw new Error("MICROSOFT_REDIRECT_URI harus berupa HTTPS URL callback Microsoft yang valid.");
  }

  return redirect.toString();
}
