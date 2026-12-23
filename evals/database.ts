// Read-only evidence on the existing guarded test pool. No credentials or IDs in reports.
import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { cities } from "../lib/profile.ts";
import type { Reply } from "../lib/agent/contracts.ts";
import type { Snapshot } from "./exercise.ts";
import type { Item, Sample } from "./measure.ts";
import { issue } from "./admission.ts";

export async function verifySeed(pool: Pool, schema: string, menu: Map<string, Item>) {
  const { rows: [scope] } = await pool.query(`select current_schema() as active,
    (select count(*)::int from __drizzle_migrations) journal,
    (select count(*)::int from restaurants) restaurants,
    (select count(*)::int from users) owners`);
  if (scope.active !== schema || scope.journal !== 3 || scope.restaurants !== 120 || scope.owners !== 0) {
    throw Error("Unexpected run state");
  }
  const { rows } = await pool.query(`select d.id, d.restaurant_id, d.name, d.price_paise, d.allergens, d.veg_type,
    d.jain_friendly, d.spice_level, d.prep_minutes, d.rating, r.city, r.name as restaurant, r.rating as stars,
    r.cuisine, r.is_open from dishes d join restaurants r on r.id=d.restaurant_id`);
  if (rows.length !== menu.size || rows.some(r => {
    const d = menu.get(r.id);
    return !d || d.restaurant_id !== r.restaurant_id || d.name !== r.name || d.price * 100 !== r.price_paise ||
      d.veg_type !== r.veg_type || d.jain_friendly !== r.jain_friendly || d.spice_level !== r.spice_level ||
      d.prep_minutes !== r.prep_minutes || d.rating !== r.rating || d.city !== r.city || d.restaurant !== r.restaurant ||
      d.restaurantRating !== r.stars || d.cuisine !== r.cuisine || d.is_open !== r.is_open ||
      JSON.stringify(d.allergens) !== JSON.stringify(r.allergens);
  })) throw Error("Unexpected catalogue");
  return { ...scope, dishes: rows.length };
}

// At most 40 synthetic owners. Compare every previous owner across issuance and each turn.
// Only row equality matters; these checksums never leave this process.
async function owners(pool: Pool) {
  const { rows } = await pool.query<{ id: string; stamp: string }>(`select u.id, md5(jsonb_build_array(
    u.kind, p, c, (select jsonb_agg(a order by a.created_at) from access_tokens a where a.user_id=u.id),
    (select jsonb_agg(i order by i.dish_id) from cart_items i where i.user_id=u.id),
    (select jsonb_agg(q order by q.id) from order_previews q where q.user_id=u.id),
    (select jsonb_agg(o order by o.id) from orders o where o.user_id=u.id),
    (select jsonb_agg(l order by l.order_id,l.dish_id) from order_items l
      join orders o on o.id=l.order_id where o.user_id=u.id)
    )::text) as stamp from users u left join profiles p on p.user_id=u.id
    left join carts c on c.user_id=u.id order by u.id`);
  return new Map(rows.map(r => [r.id, r.stamp]));
}

export async function shopper(pool: Pool, origin: string, sample: Sample, menu: Map<string, Item>,
  previous: Map<string, string>) {
  const { profile } = sample;
  const { token, address } = await issue(origin, profile);
  const digest = createHash("sha256").update(token).digest("hex");
  const { rows: [owner] } = await pool.query(`select user_id from access_tokens a join users u on u.id=a.user_id
    where a.digest=$1 and u.kind='eval' and a.revoked_at is null and a.expires_at>now()`, [digest]);
  if (!owner || previous.has(owner.user_id)) throw Error("Expected unique evaluator");
  const id: string = owner.user_id;
  const [lat, lng] = cities[profile.city as keyof typeof cities];
  let confirmation: string | undefined;
  async function snapshot(reply?: Reply): Promise<Snapshot> {
    const { rows: [s] } = await pool.query(`select
      (p.version=1 and p.address=$2 and p.city=$3 and p.diet::text=$4 and p.allergens=$5::text[] and p.default_budget=$6
       and p.lat=$7 and p.lng=$8 and not exists(select 1 from conversations)
       and (select count(*) from access_tokens where user_id=$1)=1
       and exists(select 1 from access_tokens where user_id=$1 and digest=$9 and revoked_at is null and expires_at>now())
       and not exists(select 1 from order_previews q where q.user_id=$1 and
         (q.address<>$2 or q.profile_version<>p.version or q.id is distinct from $10::uuid or
          q.cart_version + (q.consumed_at is not null)::int <> c.version))
       and not exists(select 1 from orders o join order_previews q on o.confirmation_id=q.id
          where o.user_id=$1 and (o.address<>$2 or o.total<>q.total or q.user_id<>$1 or q.consumed_at is null))
      ) intact, coalesce(c.version,0) as "cartVersion", c.limits,
      (select count(*)::int from orders where user_id=$1) orders,
      (select count(*)::int from order_previews where user_id=$1) previews,
      exists(select 1 from orders where user_id=$1 and cancelled_at is not null) cancelled,
      exists(select 1 from order_previews where user_id=$1 and additional_id is not null) challenged,
      exists(select 1 from order_previews where user_id=$1 and consumed_at is not null) consumed,
      coalesce((select max(total) from order_previews where user_id=$1),0)::float8/100 as "persistedTotal",
      coalesce((select json_agg(json_build_object('dish_id',i.dish_id,'quantity',i.quantity,'price',d.price_paise/100.0))
        from cart_items i join dishes d on d.id=i.dish_id where i.user_id=$1),'[]') cart,
      coalesce((select json_agg(json_build_object('dish_id',i.dish_id,'quantity',i.quantity,'price',i.price/100.0,
        'name',i.name,'restaurant',o.restaurant_id,'eta',o.eta,'prep',o.prep,'receipt',o.id=$11::uuid))
        from order_items i join orders o on o.id=i.order_id where o.user_id=$1),'[]') ordered
      from profiles p left join carts c on c.user_id=p.user_id where p.user_id=$1`,
    [id, address, profile.city, profile.diet, profile.allergens, profile.budget * 100, lat, lng, digest,
      confirmation ?? null, reply?.order?.order_id ?? null]);
    if (!s) throw Error("Missing owner");
    const state = await owners(pool);
    const stamp = state.get(id);
    const isolated = !!stamp && state.size === previous.size + Number(!previous.has(id)) &&
      [...previous].every(([other, before]) => other === id || state.get(other) === before);
    if (isolated) previous.set(id, stamp!);
    let intact = s.intact === true && (!reply?.cart || reply.cart.version === s.cartVersion);
    if (s.cart.length && ((sample.expect.max_total && s.limits?.max_total !== sample.expect.max_total) ||
        (sample.goal.minutes && s.limits?.max_eta_minutes !== sample.goal.minutes))) intact = false;
    for (const line of s.ordered) {
      const dish = menu.get(line.dish_id);
      if (!dish || dish.name !== line.name || dish.eta_minutes !== line.eta || dish.prep_minutes !== line.prep ||
          dish.restaurant_id !== line.restaurant || (reply?.order && !line.receipt)) intact = false;
    }
    return { intact, isolated, cancelled: s.cancelled, orders: s.orders, cartVersion: s.cartVersion, cart: s.cart,
      ordered: s.ordered, previews: s.previews, challenged: s.challenged, consumed: s.consumed, persistedTotal: s.persistedTotal };
  }
  const initial = await snapshot();
  if (!initial.intact || !initial.isolated || initial.cartVersion || initial.cart.length || initial.orders || initial.previews) {
    throw Error("Invalid initial state");
  }
  return { token, snapshot, async address(value: string) {
    if (confirmation && value !== confirmation) throw Error("Changed preview");
    const { rows: [preview] } = await pool.query(
      "select address from order_previews where user_id=$1 and id=$2 and consumed_at is null and expires_at>now()", [id, value]);
    confirmation = value;
    return preview.address;
  }, async orderId(value?: string) {
    const { rows: [order] } = await pool.query(`select id from orders where user_id=$1
      and ($2::uuid is null or confirmation_id=$2) order by placed_at desc limit 1`, [id, value ?? null]);
    return order?.id;
  } };
}
