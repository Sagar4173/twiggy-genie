import { useRef, useSyncExternalStore } from "react";
import type { Cart } from "../lib/agent/contracts";
import { Icon } from "./counter";
import { money } from "./ordering";

type Props = {
  cart?: Cart;
  budget: number;
  loading: boolean;
  locked: boolean;
  reviewing: boolean;
  blocked: boolean;
  outdated: boolean;
  send: (text: string) => void;
};
const mobile = () => window.matchMedia("(max-width:900px)");
function subscribe(change: () => void) {
  const screen = mobile();
  screen.addEventListener("change", change);
  return () => screen.removeEventListener("change", change);
}
export default function OrderReceipt({ cart, budget, loading, locked, reviewing, blocked, outdated, send }: Props) {
  const compact = useSyncExternalStore(subscribe, () => mobile().matches, () => false);
  const sheet = useRef<HTMLDialogElement>(null);
  function act(text: string) {
    sheet.current?.close();
    send(text);
  }
  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0);
  const ticket = <>
    <div className="ticket-head">
      <h2 id="order-title">Your order</h2>
      {compact ? <button aria-label="Close cart" onClick={() => sheet.current?.close()}><Icon name="close" /></button> :
        <Icon name="note" />}
    </div>
    {outdated && <p className="warning">Last known cart · check for changes</p>}
    {!cart ? <p className="blank">{loading ? "Checking your cart…" : "Check your cart for the latest total."}</p> :
      !count ? <div className="blank">
        <Icon name="bag" />
        <strong>Your cart is empty</strong>
        <p>Choose a dish to see your total and delivery estimate here.</p>
      </div> : <>
        <div className="ticket-meta"><span>{cart.restaurant_id}</span><span>{count} {count === 1 ? "item" : "items"}</span></div>
        <ul>{cart.items.map(item => <li key={item.dish_id}>
          <div className="line"><span>{item.name}<small>{item.dish_id} · {item.quantity} × {money(item.price)}</small></span>
            <strong>{money(item.subtotal)}</strong></div>
          {!reviewing && <fieldset className="edit-line" disabled={locked}>
            <div className="stepper">
              <button aria-label={`Decrease cart ${item.dish_id}`} disabled={item.quantity <= 1 || blocked}
                onClick={() => act(`set ${item.dish_id} to ${item.quantity - 1}`)}>−</button>
              <span>{item.quantity}</span>
              <button aria-label={`Increase cart ${item.dish_id}`} disabled={item.quantity >= 99 || blocked}
                onClick={() => act(`set ${item.dish_id} to ${item.quantity + 1}`)}>+</button>
            </div>
            <button aria-label={`Remove ${item.dish_id}`} onClick={() => act(`remove ${item.dish_id}`)}>Remove</button>
          </fieldset>}
        </li>)}</ul>
        <div className="ticket-meta"><span>Estimated delivery</span><strong>{cart.eta_minutes} min</strong></div>
        {cart.blocked_reason && <p className="warning">Checkout blocked: {cart.blocked_reason.replaceAll("_", " ")}</p>}
        {cart.over_default_budget && <p className="warning">Over saved budget by {money(cart.total - budget)}</p>}
        {cart.requires_additional_confirmation && <p className="extra-note">Separate amount approval required.</p>}
      </>}
    <div className="totals">
      <div><span>Saved budget</span><span>{money(budget)}</span></div>
      <div className="total"><span>Total</span><strong>{cart ? money(cart.total) : "—"}</strong></div>
    </div>
    {!reviewing && <fieldset disabled={locked}>
      {!cart ? <button className="primary" onClick={() => act("cart")}>Check cart</button> :
        <button className="primary" disabled={!count || !!cart.blocked_reason || blocked} onClick={() => act("checkout")}>
          Preview order <span aria-hidden="true">→</span>
        </button>}
      <div className="ticket-actions">
        {cart && <button onClick={() => act("cart")}>View cart</button>}
        <button onClick={() => act("track")}>Track order</button>
      </div>
    </fieldset>}
  </>;
  if (!compact) return <aside className="ticket" aria-labelledby="order-title">{ticket}</aside>;
  return <>
    <div className="cart-dock">
      <button aria-label="Open cart" aria-haspopup="dialog" aria-describedby="cart-description"
        onClick={() => sheet.current?.showModal()}>
        <Icon name="bag" />
        <span id="cart-description">{outdated ? "Cart needs checking" : !cart ? "Check cart" : count ?
          `${count} ${count === 1 ? "item" : "items"} · ${money(cart.total)} · ${cart.eta_minutes} min` : "Your cart is empty"}</span>
        <strong>View ↑</strong>
      </button>
    </div>
    <dialog ref={sheet} className="order-sheet" aria-labelledby="order-title"><div className="ticket">{ticket}</div></dialog>
  </>;
}
