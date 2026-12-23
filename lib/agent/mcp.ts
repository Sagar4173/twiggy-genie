import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { appOrigin } from "../auth/origin.ts";
import { inputs } from "../commerce/input.ts";
import { outputs } from "../mcp/outputs.ts";
import { ToolRefusal } from "./controller.ts";
import type { Result, ToolName, Tools, Trace } from "./contracts.ts";

async function open(bearer: string, signal: AbortSignal, trace: Trace[], progress: (tool: string) => void) {
  const url = new URL("/mcp", appOrigin(process.env));
  const client = new Client({ name: "genie-web", version: "1" }, { versionNegotiation: { mode: "auto" } });
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: { headers: { Authorization: `Bearer ${bearer}` }, redirect: "error", cache: "no-store" },
    fetch: (target, init) => {
      if (String(target) !== url.href) throw Error("Untrusted endpoint");
      return fetch(target, { ...init, redirect: "error",
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000), ...(init?.signal ? [init.signal] : [])]) });
    },
  });
  const close = () => client.close().catch(() => {});
  try {
    await client.connect(transport, { timeout: 10000, signal });
    const { tools } = await client.listTools({}, { timeout: 10000, signal });
    if (!Object.keys(outputs).every(name => tools.some(t => t.name === name))) throw Error("Incomplete discovery");
    const call: Tools["call"] = async <K extends ToolName>(name: K, args: Record<string, unknown>) => {
      signal.throwIfAborted();
      if (trace.length >= 8) throw Error("Tool limit");
      const entry = { tool: name, ms: 0, ok: false };
      trace.push(entry);
      progress(name);
      const start = performance.now();
      try {
        inputs[name].parse(args);
        const result = await client.callTool({ name, arguments: args }, { signal, timeout: 10000 });
        if (result.isError) {
          const first = result.content[0];
          const code = first?.type === "text" ? JSON.parse(first.text)?.code : undefined;
          if (typeof code !== "string" || code === "SERVICE_UNAVAILABLE") throw Error("Uncertain outcome");
          throw new ToolRefusal(code);
        }
        const data = outputs[name].parse(result.structuredContent) as Result<K>;
        entry.ok = true;
        return data;
      } finally { entry.ms = Math.round(performance.now() - start); }
    };
    return { call, close };
  } catch (error) {
    await close();
    throw error;
  }
}

export async function connect(bearer: string, signal: AbortSignal, trace: Trace[], progress: (tool: string) => void) {
  const primary = await open(bearer, signal, trace, progress);
  // A timed-out write can still commit. An independent, read-only check has
  // its own budget inside the same lease. Never replay the previous request.
  const recover: NonNullable<Tools["recover"]> = async (name, args) => {
    const recovery = await open(bearer, AbortSignal.timeout(6000), trace, progress);
    try { return await recovery.call(name, args); }
    finally { await recovery.close(); }
  };
  return { ...primary, recover };
}
