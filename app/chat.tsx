"use client";

import { useEffect, useRef, useState } from "react";
import brand from "../brand.json";
import type { Event, Reply } from "../lib/agent/contracts";

type Final = Extract<Event, { reply: Reply }>;
const actions = { checkout: "yes", extra: "confirm total", cancel: "confirm cancellation" };

function Summary({ reply }: { reply: Reply }) {
  const cart = reply.cart;
  const order = reply.order;
  const lines = order ?? cart;
  if (!lines) return null;
  return <div className="receipt">
    <strong>{order ? `Order · ${order.status.replaceAll("_", " ")}` : "Cart"} · ₹{lines.total}</strong>
    {order && <p>Order reference: {order.order_id}</p>}
    {lines.items.length > 0 && <>
      <ul>{lines.items.map(i => <li key={i.dish_id}>
        {i.quantity} × {i.name} ({i.dish_id}) · ₹{i.subtotal}
      </li>)}</ul>
      <p>{lines.restaurant_id}{lines.eta_minutes !== null && ` · ETA ${lines.eta_minutes} min`}</p>
    </>}
    {cart?.blocked_reason && <p className="warning">Checkout blocked: {cart.blocked_reason.replaceAll("_", " ")}</p>}
    {reply.address && <p>Deliver to: <strong>{reply.address}</strong></p>}
    {reply.approval && <p>Approval expires at {new Date(reply.approval.expires).toLocaleTimeString()}.</p>}
  </div>;
}

export default function Chat({ city, diet }: { city: string; diet: string }) {
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [result, setResult] = useState<Final>();
  const [progress, setProgress] = useState("Opening chat…");
  const [error, setError] = useState("");
  const [online, setOnline] = useState(false);
  const revision = useRef<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const reply = result?.reply;
  const stage = reply?.approval?.kind;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/chat", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw Error();
      const data = await response.json();
      revision.current = data.revision;
      setOnline(data.inference);
      setProgress("");
    }).catch(() => {
      if (!controller.signal.aborted) { setError("Couldn’t load your chat. Reload to retry."); setProgress(""); }
    });
    return () => { controller.abort(); active.current?.abort(); };
  }, []);

  async function send(text: string) {
    if (progress || active.current || !text.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    setDraft("");
    setProgress("Sending…");
    setResult(undefined);
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(50000)]),
        body: JSON.stringify({ text, revision: revision.current, nonce: reply?.approval?.nonce }),
      });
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
          if ("progress" in event) { setProgress(event.progress.replaceAll("_", " ")); continue; }
          revision.current = event.revision;
          setHistory(current => [...current, `You: ${text}`, `${brand.assistant}: ${event.reply.message}`].slice(-12));
          setResult(event);
          return;
        }
      }
    } catch {
      setError("Chat interrupted or busy. Reload and check your cart and order before trying again.");
    } finally { active.current = null; setProgress(""); }
  }

  const label = stage === "cancel" ? "Confirm cancellation" : stage === "extra" ? `Approve ₹${reply?.cart?.total}`
    : reply?.cart?.requires_additional_confirmation ? "Continue to amount approval" : `Place order · ₹${reply?.cart?.total}`;
  const limits = result?.limits;
  return <section className="chat" aria-label={brand.assistant}>
    <h1>{brand.opening}</h1>
    <p>{city} · {diet} · {online ? "AI search enabled. Leave personal details out of messages." : "Local search · AI offline"}</p>
    <p>Only listed allergens checked. Catalogue coverage is incomplete.</p>
    {history.length > 2 && <details><summary>Previous messages</summary>
      {history.slice(0, -2).map((line, i) => <p key={i}>{line}</p>)}</details>}
    {result && <details><summary>{result.source} · {result.trace.length} tool calls</summary>
      {result.usage && <p>Tokens: {result.usage.prompt_tokens} in, {result.usage.completion_tokens} out</p>}
      {result.trace.map((t, i) => <p key={i}>{t.tool} · {t.ok ? "OK" : "check failed"} · {t.ms} ms</p>)}</details>}
    {limits && <p>{[limits.diet, ...limits.exclude_allergens?.map(x => `avoid ${x}`) ?? [],
      limits.max_total && `up to ₹${limits.max_total}`, limits.max_eta_minutes && `within ${limits.max_eta_minutes} min`]
      .filter(Boolean).join(" · ")}</p>}
    <div aria-live="polite">
      {result?.source === "unavailable" && <p className="warning">AI search unavailable. Check the local filters before adding.</p>}
      {progress && <p role="status">{progress}…</p>}
      {reply && <><p className="answer">{reply.message}</p><Summary reply={reply} /></>}
    </div>
    {error ? <p role="alert">{error} <button onClick={() => location.reload()}>Reload</button></p> :
      <fieldset disabled={!!progress}>
        {reply?.choices?.map(d => <div className="option" key={d.dish_id}>
          <div><strong>{d.name} · ₹{d.price}</strong> · {d.dish_id}
            <p>{d.restaurant} ({d.restaurant_id}) · {d.cuisine} · ★ {d.rating}</p>
            <p>{d.veg_type}{d.jain_friendly && " · Jain"} · Spice {d.spice_level}/5 · {d.eta_minutes} min</p>
            <p>Listed allergens: {d.allergens.join(", ") || "none"}</p>
          </div>
          <button type="button" disabled={!!draft.trim()} aria-label={`Add ${reply.quantity} ${d.dish_id}`}
            onClick={() => send(`add ${reply.quantity} ${d.dish_id}`)}>Add {reply.quantity}</button>
        </div>)}
        {stage && <div className="tools">
          <button type="button" className="primary" disabled={!!draft.trim()} onClick={() => send(actions[stage])}>{label}</button>
          <button type="button" onClick={() => send("no")}>Decline</button>
        </div>}
        <form onSubmit={e => { e.preventDefault(); void send(draft); }}>
          <label>Message {brand.assistant}
            <input value={draft} onChange={e => setDraft(e.target.value)} maxLength={500}
              placeholder="e.g. Mild dosa under ₹300" required autoComplete="off" />
          </label>
          <button disabled={!draft.trim()}>Send</button>
        </form>
        <fieldset className="tools" disabled={!!draft.trim()}>
          <button onClick={() => send("cart")}>View cart</button>
          {!stage && <button onClick={() => send("checkout")}>Preview order</button>}
          <button onClick={() => send("track")}>Track order</button>
          {reply?.order?.can_cancel && !stage && <button onClick={() => send("cancel order")}>Cancel order</button>}
          <button onClick={() => send("new request")}>New request</button>
        </fieldset>
        <p>Try “add first”, “make it two”, “remove D0001”, “swap it for D0002” or “clear cart”.</p>
      </fieldset>}
  </section>;
}
