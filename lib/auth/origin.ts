export function appOrigin(env: Readonly<Record<string, string | undefined>>) {
  const domain = env.VERCEL_URL;
  const preview = env.VERCEL_ENV === "preview" && domain && /^[a-z0-9-]+\.vercel\.app$/.test(domain)
    ? `https://${domain}` : undefined;
  const origin = env.APP_URL || preview;
  if (!origin) return;
  const url = URL.parse(origin);
  if (url?.origin !== origin) return;
  if (url.protocol === "https:") return origin;
  if (!env.VERCEL && !env.VERCEL_ENV && url.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return origin;
}
