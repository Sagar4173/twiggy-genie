import { NextResponse } from "next/server";
import { json, invalid, route, unauthorized } from "../../../lib/auth/http";
import { authenticateWeb, ownProfile } from "../../../lib/auth/identity";
import { allowed } from "../../../lib/auth/requests";
import { turn, type Event } from "../../../lib/agent/contracts";
import { rememberLimits, runChatTurn } from "../../../lib/agent/controller";
import { assistanceEnabled, comparisonSource, productionInterpreter } from "../../../lib/agent/production";
import { connect } from "../../../lib/agent/mcp";
import { claim, metadata, resume } from "../../../lib/agent/store";
import { project, recordActivity } from "../../../lib/agent/workspace";
import { combine } from "../../../lib/commerce/policy";

export const runtime = "nodejs";
export const maxDuration = 60;
export const GET = route("read", async request => {
  const owner = await authenticateWeb(request);
  if (!owner) return unauthorized();
  return json({ ...await resume(owner.userId, request.headers.get("X-Genie-Workspace") === "1"), inference: assistanceEnabled() });
});

export const POST = route("chat", async (request, body) => {
  const owner = await authenticateWeb(request);
  if (!owner) return unauthorized();
  const parsed = turn.safeParse(body);
  if (!parsed.success) return invalid();
  if (!await allowed(`chat:${owner.userId}`)) return json({ error: "Please wait a minute." }, 429);
  const { text, revision, nonce, cartVersion } = parsed.data;
  const lease = await claim(owner, revision);
  if (!lease) return json({ error: "Another turn changed this chat. Refresh the cart." }, 409);
  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal, AbortSignal.timeout(40000)]);
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      function emit(event: Event) {
        if (!stop.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      }
      const progress = (step: string) => emit({ progress: step });
      const { state } = lease;
      state.trace = [];
      let client: Awaited<ReturnType<typeof connect>> | undefined;
      try {
        progress("Checking your request");
        const profile = await ownProfile(owner);
        const interpret = lease.interrupted ? undefined : productionInterpreter(parsed.data, owner.userId, signal);
        if (lease.interrupted) rememberLimits(state, text);
        client = await connect(lease.bearer, signal, state.trace, progress);
        const reply = await runChatTurn(lease.interrupted ? { text: "review status" } : { text, nonce, cartVersion }, state, profile,
          { ...metadata(owner.userId), call: client.call, recover: client.recover }, undefined, interpret);
        if (lease.interrupted) reply.message = `Previous turn interrupted. No action repeated. ${reply.message}`;
        const source = comparisonSource(parsed.data.aiConsent, reply.comparison);
        recordActivity(state, reply, source);
        const next = await lease.finish(state);
        emit({ revision: next, reply, source, workspace: project(state),
          trace: state.trace, limits: combine(state.preferences, reply.cart?.constraints ?? {}) });
      } catch {
        rememberLimits(state, text);
        await lease.finish(state).catch(() => {});
        emit({ error: "Connection interrupted. Refresh the cart and check order status before retrying." });
      } finally {
        await client?.close();
        if (!stop.signal.aborted) controller.close();
      }
    },
    cancel() { stop.abort(); },
  });
  return new NextResponse(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "private, no-store, no-transform", "X-Content-Type-Options": "nosniff" } });
});
