export function admission(env: Readonly<Record<string, string | undefined>>) {
  if (env.TWIGGY_M6 !== "approved-40" || env.TWIGGY_M6_FREE !== "unfunded-zdr-40" ||
      env.TWIGGY_M6_RUNTIME !== "comparison-verified" || env.VERCEL || env.VERCEL_ENV ||
      env.TWIGGY_ENV !== "test" || env.DATABASE_URL || env.DATABASE_DIRECT_URL || env.DB_WRITE_CONFIRM ||
      env.TWIGGY_TEST_RUN || Object.keys(env).some(k => /^GENIE_/i.test(k))) throw Error("M6 preflight refused");
}
