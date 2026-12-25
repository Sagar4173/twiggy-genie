import { useState } from "react";
import type { Cart, Choice } from "../lib/agent/contracts";
import { paise } from "../lib/commerce/policy";
import { dishDiet, money } from "./ordering";

type Props = {
  choices: Choice[]; quantity: number; cart?: Cart; cap?: number; budget: number;
  send: (text: string) => void;
};

function Compare({ choices, cart }: Pick<Props, "choices" | "cart">) {
  const [indices, setIndices] = useState([0, 1]);
  const pair = indices.map(index => choices[index]);
  const [a, b] = pair;
  const cheaper = a.price < b.price ? a : b;
  const faster = a.eta_minutes < b.eta_minutes ? a : b;
  return <div className="comparison">
    <table>
      <caption>Per serving · {cart?.items.length ? "ETA including your cart" : "dish estimates"}</caption>
      <thead><tr><th scope="col">Dish</th>{pair.map((d, i) =>
        <th scope="col" key={i}>
          <select aria-label={`Compare dish ${i + 1}`} value={d.dish_id}
            onChange={e => {
              const next = e.target.selectedIndex;
              setIndices(next === indices[1 - i] ? [...indices].reverse() : i ? [indices[0], next] : [next, indices[1]]);
            }}>
            {choices.map(c => <option key={c.dish_id} value={c.dish_id}>{c.dish_id}</option>)}
          </select>{d.name}
        </th>)}</tr></thead>
      <tbody>{[
        ["Price", money(a.price), money(b.price)], ["ETA", `${a.eta_minutes} min`, `${b.eta_minutes} min`],
        ["Rating", a.rating, b.rating], ["Spice", `${a.spice_level}/5`, `${b.spice_level}/5`],
        ["Allergens", ...pair.map(d => d.allergens.join(", ").replaceAll("_", " ") || "None listed")],
      ].map(([label, ...values]) => <tr key={label}><th scope="row">{label}</th>
        {values.map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody>
    </table>
    <p>{a.price === b.price ? "Same price" : `${cheaper.dish_id} costs ${money(Math.abs(a.price - b.price))} less`}
      {a.eta_minutes === b.eta_minutes ? ". Same ETA." : `. ${faster.dish_id} is ${Math.abs(a.eta_minutes - b.eta_minutes)} min sooner.`}</p>
  </div>;
}

function Option({ dish: d, quantity, cart, cap, budget, send }: Omit<Props, "choices"> & { dish: Choice }) {
  const [count, setCount] = useState(quantity);
  const current = cart?.items.find(item => item.dish_id === d.dish_id)?.quantity ?? 0;
  const cost = (n: number) => paise(cart?.total ?? 0) + paise(d.price) * n;
  const exceeds = cap !== undefined && cost(count) > paise(cap);
  const full = current + count >= 99;
  return <article className="option">
    <div className="dish-heading"><h3>{d.name}</h3><strong>{money(d.price)} <small>each</small></strong></div>
    <p>{d.restaurant} · {d.cuisine} · {d.restaurant_id}</p>
    <div className="dish-facts"><strong>★ {d.rating}</strong> · {d.eta_minutes} min · {dishDiet(d)} · Spice {d.spice_level}/5</div>
    <p>Allergens: {d.allergens.join(", ").replaceAll("_", " ") || "none listed"}</p>
    <div className="dish-actions">
      <small>{d.dish_id}</small>
      <div className="stepper">
        <button aria-label={`Decrease ${d.dish_id}`} disabled={count <= 1} onClick={() => setCount(count - 1)}>−</button>
        <output>{count}</output>
        <button aria-label={`Increase ${d.dish_id}`} disabled={full} onClick={() => setCount(count + 1)}>+</button>
      </div>
      <button className="add" disabled={exceeds || current + count > 99 || !!cart?.blocked_reason}
        aria-label={`Add ${count} ${d.dish_id}`} onClick={() => send(`add ${count} ${d.dish_id}`)}>
        Add {count} · {money(d.price, count)}
      </button>
    </div>
    {exceeds ? <p className="warning">Over your {money(cap)} limit. Reduce the quantity.</p> :
      cost(count) > paise(budget) && <p>Above saved budget · extra approval required</p>}
  </article>;
}

export default function Recommendations({ choices, ...props }: Props) {
  const [compare, setCompare] = useState(false);
  if (!choices.length) return null;
  const cart = props.cart;
  const options = cart?.items.length ? choices.map(d => d.restaurant_id === cart.restaurant_id ?
    { ...d, eta_minutes: Math.max(cart.eta_minutes, d.eta_minutes) } : d) : choices;
  return <section className="menu-list" aria-label="Recommendations">
    <div className="menu-heading"><h2>{choices.length} {choices.length === 1 ? "option" : "options"}</h2>
      {choices.length > 1 && <button aria-expanded={compare} onClick={() => setCompare(!compare)}>
        {compare ? "Close comparison" : "Compare dishes"}</button>}</div>
    {compare && <Compare choices={options} cart={cart} />}
    {options.map(d => <Option key={d.dish_id} dish={d} {...props} />)}
  </section>;
}
