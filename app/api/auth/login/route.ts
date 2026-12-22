import { setSession, signIn } from "../../../../lib/auth/identity";
import { invalid, json, route } from "../../../../lib/auth/http";
import { credentials } from "../../../../lib/auth/validation";

export const POST = route("login", async (_, body) => {
  const input = credentials.safeParse(body);
  if (!input.success) return invalid();
  const session = await signIn(input.data);
  if (!session) return json({ error: "Check your email and password." }, 401);
  return setSession(json({ ok: true }), session);
});
