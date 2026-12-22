import { register, setSession } from "../../../../lib/auth/identity";
import { invalid, json, route } from "../../../../lib/auth/http";
import { registration } from "../../../../lib/auth/validation";

export const POST = route("signup", async (_, body) => {
  const input = registration.safeParse(body);
  if (!input.success) return invalid();
  const session = await register(input.data.profile, input.data);
  if (!session) return json({ error: "Unable to create account. Try signing in." }, 409);
  return setSession(json({ ok: true }, 201), session);
});
