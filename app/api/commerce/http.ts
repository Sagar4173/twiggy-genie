import { authenticateBearer, authenticateWeb } from "../../../lib/auth/identity";
import { json, route, unauthorized } from "../../../lib/auth/http";
import { commerce } from "../../../lib/commerce/service";
import { CommerceError } from "../../../lib/commerce/policy";

export function endpoint(name: keyof typeof commerce) {
  const read = name === "view_cart";
  return route(read ? "read" : "commerce", async (request, body) => {
    const owner = request.headers.has("authorization")
      ? await authenticateBearer(request.headers)
      : await authenticateWeb(request);
    if (!owner) return unauthorized();
    try {
      return json(await commerce[name](owner, read ? {} : body));
    } catch (error) {
      if (error instanceof CommerceError) return json({ code: error.message }, error.status);
      throw error;
    }
  });
}
