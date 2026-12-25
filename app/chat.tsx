"use client";

import { useEffect, useRef, useState } from "react";
import brand from "../brand.json";
import type { Cart, Event, Reply, Workspace } from "../lib/agent/contracts";
import type { Profile } from "./account";
import { Icon, Opening } from "./counter";
import OrderReceipt from "./order-receipt";
import { allergyTags } from "../lib/profile";
import OrderReview from "./order-review";
import Recommendations from "./recommendations";
import Voice from "./voice";
import { holds, recap, requestLabels, toolLabels } from "./ordering";
import { combine } from "../lib/commerce/policy";

type Final = Extract<Event, { reply: Reply }>;
type Exchange = { text: string; answer: string; source: string };
const attribution = (source: string) => source === "local" ? "Local assistance" :
  source === "unavailable" ? "Local comparison · AI unavailable" : "AI-assisted comparison";

async function resume(signal: AbortSignal): Promise<{ revision: string | null; workspace?: Workspace; inference: boolean }> {
  const response = await fetch("/api/chat", { headers: { "X-Genie-Workspace": "1" }, signal });
  if (!response.ok) throw Error();
  return response.json();
}

function Trace({ result }: { result: Final }) {
  return <details className="trace">
    <summary>{attribution(result.source)} · {result.trace.length} tool {result.trace.length === 1 ? "call" : "calls"}</summary>
    {result.usage && <p>Tokens: {result.usage.prompt_tokens} in, {result.usage.completion_tokens} out</p>}
    {result.trace.map((t, i) => <p key={i}>{toolLabels[t.tool]} · {t.ok ? "OK" : "check failed"} · {t.ms} ms</p>)}
  </details>;
}
function Previous({ history, restored }: { history: Exchange[]; restored: Workspace["activity"] }) {
  const previous = history.slice(0, -1);
  const row = (turn: Exchange, i: number) => <div className="past" key={i}>
    <p><strong>You</strong> · {turn.text}</p>
    <p><strong>{brand.assistant}</strong> · {turn.answer}</p>
    {turn.source !== "local" && <small>{attribution(turn.source)}</small>}
  </div>;
  return <>
    {(restored.length > 0 || previous.length > 1) && <details className="earlier">
      <summary>Earlier activity</summary>
      {restored.map((entry, i) => <p key={i}>{recap(entry)}</p>)}
      {previous.slice(0, -1).map(row)}
    </details>}
    {previous.slice(-1).map(row)}
  </>;
}

export default function Chat({ profile, diet }: { profile: Profile; diet: string }) {
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<Exchange[]>([]);
  const [restored, setRestored] = useState<Workspace["activity"]>([]);
  const [workspace, setWorkspace] = useState<Workspace>();
  const [result, setResult] = useState<Final>();
  const [progress, setProgress] = useState("Opening chat…");
  const [error, setError] = useState("");
  const [online, setOnline] = useState(false);
  const [dictated, setDictated] = useState(false);
  const [cart, setCart] = useState<Cart>();
  const composer = useRef<HTMLInputElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const revision = useRef<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const reply = result?.reply;
  const stage = reply?.approval?.kind;
  const unknownAllergy = profile.allergens.some(label => !allergyTags.includes(label));
  const started = !!history.length || !!restored.length || !!workspace?.hold || !!workspace?.canRefresh || !!workspace?.needsReview;

  useEffect(() => {
    const controller = new AbortController();
    resume(AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])).then(async data => {
      revision.current = data.revision;
      setOnline(data.inference);
      setWorkspace(data.workspace);
      setRestored(data.workspace?.activity ?? []);
      const snapshot = await fetch("/api/commerce/cart", {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      }).catch(() => null);
      if (snapshot?.ok) setCart(await snapshot.json());
      setProgress("");
    }).catch(() => {
      if (!controller.signal.aborted) { setError("Couldn’t load your chat. Reload to retry."); setProgress(""); }
    });
    return () => { controller.abort(); active.current?.abort(); };
  }, []);

  useEffect(() => {
    if (!progress && (result || error)) {
      latest.current?.focus({ preventScroll: true });
      latest.current?.scrollIntoView({ block: "nearest" });
    }
  }, [result, progress, error]);

  async function send(text: string, recovering = false, aiConsent?: true) {
    if (progress || active.current || !text.trim() || (error && !recovering)) return;
    const controller = new AbortController();
    active.current = controller;
    setDraft("");
    setDictated(false);
    setProgress(recovering ? "Checking cart and latest order…" : "Sending…");
    setError("");
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(50000)]);
      if (recovering) {
        const data = await resume(signal);
        revision.current = data.revision;
        setOnline(data.inference);
        setWorkspace(data.workspace);
        setRestored(data.workspace?.activity ?? []);
        setHistory([]);
      }
      const approval = reply?.approval;
      const nonce = !recovering && !dictated && approval && Date.parse(approval.expires) > Date.now() ? approval.nonce : undefined;
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({ text, revision: revision.current, nonce, aiConsent, cartVersion: recovering ? undefined : cart?.version }),
      });
      if (response.status === 409) {
        setResult(undefined);
        setError("This conversation changed or is busy. Check the latest cart and order before continuing.");
        return;
      }
      if (!response.ok || !response.body) throw Error();
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) throw Error();
        buffer += value;
        const events = buffer.split("\n");
        buffer = events.pop()!;
        for (const line of events) {
          const event: Event = JSON.parse(line);
          if ("error" in event) throw Error();
          if ("progress" in event) {
            setProgress(Object.hasOwn(toolLabels, event.progress) ?
              toolLabels[event.progress as keyof typeof toolLabels] : "Checking your request");
            continue;
          }
          revision.current = event.revision;
          setWorkspace(event.workspace);
          if (event.reply.cart) setCart(event.reply.cart);
          else if (event.reply.order && (stage === "checkout" || stage === "extra")) {
            // A receipt is not a cart snapshot. Never infer the balance from a submitted order.
            setCart(undefined);
            const snapshot = await fetch("/api/commerce/cart", { signal }).catch(() => null);
            if (snapshot?.ok) setCart(await snapshot.json().catch(() => undefined));
          }
          if (event.reply.uncertain || (recovering && (!event.reply.cart || event.reply.reason === "service-error"))) {
            setResult(undefined);
            setError("I couldn’t verify the outcome. Check your cart and latest order before trying again.");
            return;
          }
          setHistory(current => [...current, { text, answer: event.reply.message, source: event.source }].slice(-8));
          setResult(event);
          return;
        }
      }
    } catch {
      setResult(undefined);
      setError("Connection interrupted. An action may have completed. Check your cart and latest order before trying again.");
    } finally { active.current = null; setProgress(""); }
  }

  const preferences = workspace?.preferences ?? result?.limits ?? {};
  const limits = combine(preferences, cart?.constraints ?? {});
  const restrictions = requestLabels(preferences, cart);
  const blocked = unknownAllergy || !!workspace?.hold || !!limits.exclude_allergens?.includes("unknown");
  const canCompare = !stage && !blocked && (reply?.choices?.length ?? 0) >= 2;
  const offerAI = canCompare && online && /^help me choose:/i.test(draft.trim());
  const locked = !!progress || !!draft.trim() || !!error;
  function suggest(value: string) {
    setDraft(value);
    composer.current?.focus();
  }
  return <section className="counter" aria-label={brand.assistant}>
    <div className="chat">
    {!started ? <Opening /> : <h1>Ordering with {brand.assistant}</h1>}
    <div className="context">
      <span><Icon name="pin" />{profile.city}</span>
      <span><Icon name="leaf" />{diet}</span>
      {profile.allergens.length > 0 && <span>Avoid {profile.allergens.join(", ").replaceAll("_", " ")}</span>}
    </div>
    {unknownAllergy && <p className="warning">An allergy in your profile has no catalogue tag. I can’t verify an order.</p>}
    {restrictions && <p className="request-limits">This request: {restrictions}</p>}
    {workspace?.hold && <p className="warning">{holds[workspace.hold]}</p>}
    <Previous history={history} restored={restored} />
    {!result && !error && workspace?.needsReview && <p className="warning">Previous review closed. Check your cart and latest order. Request a fresh preview before approving.</p>}
    {!result && !error && restored.length > 0 && <p>Welcome back. Your recent activity is above. Check current details before continuing.</p>}
    {history.length > 0 && result && <p className="customer">{history.at(-1)?.text}</p>}
    <div className="latest" ref={latest} tabIndex={-1}>
    {progress && <p role="status" className="progress">{progress.replace(/…$/, "")}…</p>}
    {reply && <div aria-live="polite">
      {result?.source === "unavailable" && <p className="warning">AI unavailable. Using local assistance for this request.</p>}
      <p className="answer">{reply.message}</p>
      {(stage || reply.order) && <OrderReview reply={reply} budget={profile.budget} locked={locked} send={send} />}
    </div>}
    {result && <Trace result={result} />}
    {error && <div role="alert"><p>{error}</p>
      <p>Check any new restrictions again before ordering. Nothing will be resubmitted.</p>
      <button onClick={() => send("review status", true)}>Check cart and order</button>
      <button onClick={() => location.reload()}>Reload</button>
    </div>}
    </div>
    {!error &&
      <fieldset className="conversation-controls" disabled={!!progress}>
        {!!reply?.choices?.length && <fieldset disabled={locked || blocked}>
          <Recommendations key={result?.revision} choices={reply.choices} quantity={reply.quantity ?? 1}
            cart={cart} cap={limits.max_total} budget={profile.budget} send={send} />
        </fieldset>}
        {!stage && !reply?.choices?.length && workspace?.canRefresh &&
          <button disabled={locked} onClick={() => send("refresh options")}>Refresh options</button>}
        {!result && workspace?.needsReview &&
          <button disabled={locked} onClick={() => send("review status")}>Check cart and order</button>}
        {dictated && <p className="progress" role="status">Review your transcript, especially allergens, quantities and limits. Edit before sending.</p>}
        <form className="composer" onSubmit={e => { e.preventDefault(); void send(draft); }}>
          <label>Message {brand.assistant}
            <input ref={composer} id="message" value={draft} onChange={e => {
              setDraft(e.target.value);
              if (!e.target.value) setDictated(false);
            }} maxLength={500}
              placeholder="Try “Mild dosa under ₹300”" required autoComplete="off" />
          </label>
          <button aria-label="Send" disabled={!draft.trim()}><Icon name="send" /></button>
        </form>
        {offerAI && <div className="ai-choice">
          <p id="ai-disclosure">AI is optional. Groq processes a short excerpt of your preference and the two
            things you’re comparing. Leave out personal details. AI can’t place orders.
            Use Send or press Enter in the message box to keep ordering locally.</p>
          <button type="button" aria-describedby="ai-disclosure" disabled={!/^help me choose:\s*\S/i.test(draft.trim())}
            onClick={() => send(draft, false, true)}>Compare once with Groq AI</button>
        </div>}
        {!stage && <fieldset className={started ? "tools" : "tools starters"} disabled={!!draft.trim()}>
          {!started && <>
            <button aria-label="Something quick" onClick={() => suggest("Something quick")}><Icon name="clock" /><span>Something quick</span><span>Quick</span></button>
            <button aria-label="Within budget" onClick={() => suggest(`Food under ₹${profile.budget}`)}><Icon name="rupee" /><span>Within budget</span><span>Budget</span></button>
            <button aria-label="Mild food" onClick={() => suggest("Mild food")}><Icon name="leaf" /><span>Mild food</span><span>Mild</span></button>
          </>}
          {!!reply?.choices && reply.choices.length >= 2 &&
            <button onClick={() => suggest("Help me choose: ")}>Help me choose</button>}
          {started && !cart?.items.length && <button onClick={() => send("new request")}>New request</button>}
        </fieldset>}
        {canCompare && <small>Try “I can wait but saving money matters more”. {online ?
          "Use “Help me choose” for optional AI assistance." : "Compared locally."}</small>}
        {!stage && !progress && !workspace?.needsReview && <div className="language">
          <Voice reply={reply} hasDraft={!!draft} dictate={text => { setDictated(true); suggest(text); }} />
          <small>English or Hinglish · “Do plate idli, mirchi kam”</small>
        </div>}
        <p className="allergy"><Icon name="info" />Only listed allergens are checked. Catalogue information is incomplete.</p>
        <details><summary>Ordering with {brand.assistant}</summary>
          <p>Preferences saves your profile. “New request” clears meal filters with an empty cart. Try “pehla wala add karo”, “isko do kar do” or “bill dikhao”.</p>
          <p>Try “add first”, “make it two”, “remove D0001” or “swap it for D0002”. “Clear cart” removes all items and temporary preferences.</p>
          <p>Orders are simulated. No payment or delivery takes place.</p>
        </details>
      </fieldset>}
    </div>
    <OrderReceipt cart={cart} budget={profile.budget} loading={!!progress} locked={locked} reviewing={!!stage}
      blocked={blocked} outdated={!!error} send={send} />
  </section>;
}
