import { z } from "zod";
import { authenticateWeb, revoke, setSession } from "../../../../lib/auth/identity";
import { invalid, json, route, unauthorized } from "../../../../lib/auth/http";

export const POST = route("logout", async (request, body) => {
  if (!z.strictObject({}).safeParse(body).success) return invalid();
  const identity = await authenticateWeb(request);
  if (!identity) return unauthorized();
  await revoke(identity);
  return setSession(json({ ok: true }), "");
});
