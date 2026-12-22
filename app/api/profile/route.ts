import { authenticateBearer, authenticateWeb, ownProfile } from "../../../lib/auth/identity";
import { invalid, json, route, unauthorized } from "../../../lib/auth/http";
import { webProfile } from "../../../lib/auth/validation";

export const GET = route("read", async request => {
  const identity = request.headers.has("authorization")
    ? await authenticateBearer(request.headers)
    : await authenticateWeb(request);
  if (!identity) return unauthorized();
  return json(await ownProfile(identity));
});

export const PUT = route("update", async (request, body) => {
  const identity = await authenticateWeb(request);
  if (!identity) return unauthorized();
  const input = webProfile.safeParse(body);
  if (!input.success) return invalid();
  return json(await ownProfile(identity, input.data));
});
