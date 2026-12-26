import { reserveTradeoff } from "../auth/requests.ts";
import type { Message, Reply } from "./contracts.ts";
import { tradeoffAdapter } from "./inference.ts";
import { preference, type Interpreter } from "./tradeoff.ts";

// Imported only by the authenticated Node chat route. No provider, model,
// endpoint or credentials can be supplied through a chat turn.
const model = "openai/gpt-oss-120b";
const settings = new Set(["GENIE_INFERENCE", "GENIE_MODEL", "GENIE_BENCHMARK", "GENIE_GROQ_KEY"]);

export function assistanceEnabled() {
  const env = process.env;
  return typeof window === "undefined" && env.NODE_ENV === "production" &&
    env.TWIGGY_ENV === "production" && env.VERCEL_ENV === "production" &&
    env.GENIE_INFERENCE === "groq-free-zdr" && env.GENIE_MODEL === model && env.GENIE_BENCHMARK === "off" &&
    /^gsk_[A-Za-z0-9_-]{32,128}$/.test(env.GENIE_GROQ_KEY ?? "") &&
    !Object.keys(env).some(k => /^GENIE_/i.test(k) && !settings.has(k));
}

export function productionInterpreter(input: Message, owner: string, signal: AbortSignal): Interpreter | undefined {
  if (input.aiConsent !== true || input.nonce || !assistanceEnabled() ||
      !/^help me choose:/i.test(input.text) || /[\r\n]/.test(input.text)) return;
  const safe = preference(input.text);
  // Even vocabulary words can form a domain or a second, identifying sentence.
  // Accept one ordinary clause pair; never salvage part of a rejected turn.
  if (!safe || !/^[a-z]+(?:,? [a-z]+)*[.!?]?$/.test(safe.excerpt) ||
      /\bi am\b(?! in a hurry\b)/.test(safe.excerpt)) return;
  const adapter = tradeoffAdapter(process.env.GENIE_GROQ_KEY!, () => reserveTradeoff(owner));
  if (adapter.model !== model) return;
  // The route claims the chat revision. Consume its opt-in before any async work.
  let used = false;
  return async candidate => {
    if (used) throw Error("Preference consent already used");
    used = true;
    if (candidate.excerpt !== safe.excerpt || candidate.axes.join() !== safe.axes.join()) throw Error("Preference mismatch");
    return (await adapter.suggest(safe, signal)).decision;
  };
}

export function comparisonSource(consent: boolean | undefined, result: Reply["comparison"]) {
  return consent ? result === "accepted" ? model : "unavailable" : "local";
}
