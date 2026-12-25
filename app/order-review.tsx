import { useEffect, useState } from "react";
import type { Reply } from "../lib/agent/contracts";
import { money, statuses } from "./ordering";

const actions = { checkout: "yes", extra: "confirm total", cancel: "confirm cancellation" };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" });

function Consent({ reply, locked, send }: { reply: Reply; locked: boolean; send: (text: string) => void }) {
  const { kind, expires } = reply.approval!;
  const [expired, setExpired] = useState(() => Date.parse(expires) <= Date.now());
  useEffect(() => {
    const timeout = window.setTimeout(() => setExpired(true), Math.max(0, Date.parse(expires) - Date.now()));
    return () => clearTimeout(timeout);
  }, [expires]);
  const cancel = kind === "cancel";
  const cart = reply.cart;
  if (expired) return <div className="consent">
    <p className="warning" role="status">{cancel ? "Cancellation review expired." : "Preview expired. Review a new quote to continue."}</p>
    <button className="primary" disabled={locked} onClick={() => send(cancel ? "track" : "checkout")}>
      {cancel ? "Check order status" : "Refresh preview"}
    </button>
  </div>;
  const label = cancel ? "Confirm cancellation" : kind === "extra" ? `Approve ${money(cart!.total)}` :
    cart!.requires_additional_confirmation ? "Continue to amount approval" : `Place order · ${money(cart!.total)}`;
  return <div className="consent">
    <p>Expires at <time dateTime={expires}>{time(expires)} IST</time>{cancel && " · Only before preparation"}</p>
    <div>
      <button className="primary" disabled={locked} onClick={() => {
        if (Date.now() >= Date.parse(expires)) setExpired(true);
        else send(actions[kind]);
      }}>{label}</button>
      <button disabled={locked} onClick={() => send("no")}>Decline</button>
    </div>
  </div>;
}

export default function OrderReview({ reply, budget, locked, send }: {
  reply: Reply; budget: number; locked: boolean; send: (text: string) => void;
}) {
  const { order, cart, approval, address } = reply;
  const lines = order ?? cart;
  if (!lines) return null;
  const kind = approval?.kind;
  const high = lines.total > 2000;
  const heading = kind === "cancel" ? "Cancel this order?" : kind === "extra" ? "Approve the amount" :
    order ? statuses[order.status] : "Review your order";
  return <section className="review" aria-label={heading}>
    <p className="eyebrow">{order ? "Order" : kind === "extra" ? "Step 2 of 2" :
      cart?.requires_additional_confirmation ? "Step 1 of 2" : "Checkout"} · {lines.restaurant_id}</p>
    <h2>{heading}</h2>
    {order && <small>Reference: {order.order_id}</small>}
    {!order && cart?.requires_additional_confirmation && <div className="approval-note">
      {high && <p>High-value order · above ₹2,000</p>}
      {cart.over_default_budget && <p>{money(cart.total - budget)} above your {money(budget)} saved budget</p>}
      <strong>{kind === "extra" ? "Approving this amount places the order." : "You’ll approve the exact amount separately."}</strong>
    </div>}
    <ul>{lines.items.map(i => <li className="line" key={i.dish_id}>
      <span>{i.name}<small>{i.dish_id} · {i.quantity} × {money(i.price)}</small>
        {order?.status === "DELIVERED" && !approval &&
          <button disabled={locked} onClick={() => send(i.dish_id)}>Check {i.dish_id} again</button>}
      </span><strong>{money(i.subtotal)}</strong>
    </li>)}</ul>
    <div className="line review-total"><strong>Total</strong><strong>{money(lines.total)}</strong></div>
    {order?.status === "DELIVERED" && <p>Check a dish against today’s menu and your current limits before adding it again.</p>}
    {lines.eta_minutes !== null && order?.status !== "DELIVERED" &&
      <p>Estimated delivery · <strong>{lines.eta_minutes} min</strong></p>}
    {address && <p>Deliver to: <strong>{address}</strong></p>}
    {order && <ol className="timeline" aria-label="Order timeline">
      {order.timeline.map(step => <li key={step.status} aria-current={step.status === order.status ? "step" : undefined}>
        <span>{statuses[step.status]}</span><time dateTime={step.at}>{new Date(step.at).toLocaleDateString("en-IN",
          { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })} · {time(step.at)} IST</time>
      </li>)}
    </ol>}
    {approval ? <Consent key={approval.nonce} reply={reply} locked={locked} send={send} /> :
      order && !["DELIVERED", "CANCELLED"].includes(order.status) && <div className="ticket-actions">
        <button disabled={locked} onClick={() => send("track")}>Refresh status</button>
        {order.can_cancel && <button disabled={locked} onClick={() => send("cancel order")}>Cancel order</button>}
      </div>}
  </section>;
}
