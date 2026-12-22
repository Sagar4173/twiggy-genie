import { register } from "../../../../lib/auth/identity";
import { invalid, json, route } from "../../../../lib/auth/http";
import { evalProfile } from "../../../../lib/auth/validation";

export const POST = route("eval", async (_, body) => {
  const input = evalProfile.safeParse(body);
  if (!input.success) return invalid();
  const token = await register(input.data);
  if (!token) throw new Error("Identity creation failed");
  return json({ token });
});
