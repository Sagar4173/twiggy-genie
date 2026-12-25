import { combine, known, paise } from "../commerce/policy.ts";
import { constraints } from "../commerce/input.ts";
import { cartPhrase, comparisonPhrase } from "./hinglish.ts";
import { approve, cuisines, ground, matchesSpice, number, rank, recognizedDish, relatedDishes,
  requestedAllergen, uniqueLabel } from "./policy.ts";
import { compare, type Advisor } from "./comparison.ts";
import { choose, preference as softPreference, prioritize, priorityAnswer, type Axis, type Interpreter, type Preference } from "./tradeoff.ts";
import { memory, type Cart, type Choice, type Message, type Plan, type Profile, type Reply, type Result, type State, type Tools } from "./contracts.ts";

export class ToolRefusal extends Error {}
const failures: Record<string, string> = {
  FOOD_CONFLICT: "That conflicts with your diet or exclusions.",
  ALLERGY_UNVERIFIED: "The catalogue cannot verify this allergy. I’ve stopped ordering.",
  BUDGET_EXCEEDED: "That would exceed your spending limit. Reduce the quantity or clear the cart to start a new budget.",
  ETA_LIMIT: "That would exceed your delivery time limit.",
  SINGLE_RESTAURANT: "Your cart is from another restaurant. Clear it first if you want to switch.",
  RESTAURANT_CLOSED: "That restaurant is closed.",
  RESTAURANT_NOT_FOUND: "I couldn’t find that restaurant in your city.",
  EMPTY_CART: "Your cart is empty. What would you like to eat?",
  STALE_CART: "The cart changed. Review it again.",
  STALE_CONFIRMATION: "The cart, profile or menu changed. Request a new preview.",
  CONFIRMATION_EXPIRED: "This preview expired. Request a new preview.",
  CANNOT_CANCEL: "This order can no longer be cancelled.",
  QUANTITY_LIMIT: "Choose a quantity from 1 to 99.",
};

function command(text: string) {
  const value = cartPhrase(text.trim().toLowerCase().replace(/[.!]$/, ""));
  const add = /^(?:add|order) (?:the )?(?:([a-z]+|\d{1,2}) )?(d\d{4}|first|second|third|fourth|it)(?: one)?(?: x?(\d{1,2}))?(?: to (?:my |the )?cart)?(?: please)?$/.exec(value);
  const set = /^(?:make (it|that|d\d{4})|set (d\d{4}) to) (\w+)(?: please)?$/.exec(value);
  const remove = /^remove (d\d{4}|it)$/.exec(value);
  const swap = /^swap (it|d\d{4}) (?:for|with) (d\d{4})$/.exec(value);
  if (add) return { op: "add", target: add[2], amount: add[1] && add[3] ? "conflict" : add[1] ?? add[3] } as const;
  if (set) return { op: "set", target: set[1] === "that" ? "it" : set[1] ?? set[2], amount: set[3] } as const;
  if (remove) return { op: "remove", target: remove[1] } as const;
  if (swap) return { op: "swap", target: swap[1], replacement: swap[2].toUpperCase() } as const;
  if (/^clear (my |the )?cart$/.test(value)) return { op: "clear" } as const;
  if (/^(?:show |view |check )?(my |the )?cart$/.test(value)) return { op: "cart" } as const;
  if (/^(?:preview(?: (?:my )?order)?|checkout|check out|place order|show preview)$/.test(value)) return { op: "checkout" } as const;
  if (/^(?:track(?: (?:my )?order)?|order status|where is my order\??)$/.test(value)) return { op: "track" } as const;
  if (/^cancel (?:my )?order$/.test(value)) return { op: "cancel" } as const;
  if (/^(?:no|no thanks|cancel|stop|nahi|reject|never mind|nevermind|yes but wait)$/.test(value)) return { op: "decline" } as const;
  if (/^(?:yes|haan|okay|confirm|approve|maybe|ok|sure|confirm order|confirm cancellation|confirm total|approve total|place my order)\??$/.test(value)) return { op: "ambiguous" } as const;
  if (value === "new request") return { op: "reset" } as const;
  if (value === "review status") return { op: "review" } as const;
  if (value === "refresh options") return { op: "refresh" } as const;
}

export function needsPlanner(text: string) {
  return !command(text) && !/\b(?:[dr]\d{3,4}|address|password|bearer|token|api key|confirm|yes|haan)\b|@|\d{7}|https?:|[a-z0-9_-]{24}/i.test(text);
}

function choices(menus: Result<"search_restaurants">["restaurants"]): Choice[] {
  return menus.flatMap(r => r.dishes.map(d => ({ ...d, restaurant: r.name,
    restaurant_id: r.restaurant_id, restaurantRating: r.rating, cuisine: r.cuisine })));
}

function reset(state: State) {
  state.preferences = {};
  state.choices = [];
  delete state.unresolved;
  delete state.pending;
}

function showApproval(p: NonNullable<State["pending"]>): Reply["approval"] {
  return { kind: p.kind, nonce: p.nonce, expires: p.expires };
}

// Only this branch can invoke place_order or cancel_order. No Plan argument.
async function approved(p: NonNullable<State["pending"]>, state: State, tools: Tools): Promise<Reply> {
  if (Date.parse(p.expires) <= Date.now()) return { message: "Approval expired. Please review again." };
  if (p.kind === "cancel") {
    const order = await tools.call("cancel_order", { order_id: p.order });
    return { message: "Your order was cancelled.", order };
  }
  const result = await tools.call("place_order", { confirmation_id: p.confirmation, confirmed: true,
    ...(p.kind === "extra" && p.additional && { additional: { confirmation_id: p.additional, total: p.cart.total } }) });
  if (result.status === "ADDITIONAL_CONFIRMATION_REQUIRED") {
    if (p.kind !== "checkout" || result.total !== p.cart.total) throw Error("Unexpected challenge");
    const address = await tools.address!(p.confirmation);
    state.pending = { ...p, kind: "extra", nonce: crypto.randomUUID(), additional: result.additional_confirmation_id };
    return { message: `No order yet. ₹${result.total} exceeds ${p.cart.over_default_budget ? "your saved budget" : "₹2,000"}. Reply “confirm total” to approve this amount.`,
      cart: p.cart, address, approval: showApproval(state.pending) };
  }
  reset(state);
  return { message: "Order placed. Your cart is now empty.", order: result };
}

type Discovery = { advise?: Advisor; preference?: string; previous?: string[]; refresh?: boolean;
  tradeoff?: Preference; priority?: Axis; interpret?: Interpreter };
async function discover(text: string, state: State, profile: Profile, tools: Tools, cart: Cart,
  literal?: string, context?: Discovery): Promise<Reply> {
  const p = state.preferences;
  const limits = combine(p, cart.constraints);
  const id = text.match(/\bR\d{3}\b/i)?.[0].toUpperCase();
  const dish = text.match(/\bD\d{4}\b/i)?.[0].toUpperCase();
  if (context && literal && !id && !dish) {
    const conflict = requestedAllergen(literal, [...profile.allergens, ...limits.exclude_allergens ?? []]);
    if (conflict) {
      state.unresolved = "search";
      return { kind: "refusal", reason: "allergy-conflict", message: `That request conflicts with your ${conflict} exclusion. I won’t add it. Start a “new request” with an empty cart for other options.` };
    }
    const diets = [profile.diet, limits.diet];
    const meat = /\b(?:chicken|mutton|fish|prawns?|crab|shrimp)\b/.test(literal);
    if ((meat && diets.some(d => d && d !== "nonveg")) ||
        (/\beggs?\b/.test(literal) && diets.some(d => d === "veg" || d === "jain"))) {
      state.unresolved = "search";
      return { kind: "refusal", reason: "diet-conflict",
        message: "That dish conflicts with your dietary limits. I won’t add it. Start a “new request” with an empty cart for another dish." };
    }
  }
  const menus = id ? [await tools.call("get_menu", { restaurant_id: id, ...limits })]
    : (await tools.call("search_restaurants", { ...limits, limit: 20, ...(dish && { dish_id: dish }) })).restaurants;
  const restaurants = menus.map(r => ({ restaurant_id: r.restaurant_id, name: r.name, city: r.city,
    is_open: r.is_open, rating: r.rating, price_band: r.price_band, cuisine: r.cuisine, open_hours: r.open_hours }));
  if (id && !menus[0].is_open) return { kind: "refusal", reason: "restaurant-unavailable",
    message: "That restaurant is closed. Which other restaurant should I check?", restaurants };
  const catalogue = choices(menus);
  const options = catalogue.filter(d => {
    const line = cart.items.find(i => i.dish_id === d.dish_id);
    const quantity = p.quantity ?? 1;
    return (!dish || dish === d.dish_id) && (!context?.previous || context.previous.includes(d.dish_id)) &&
      (!cart.restaurant_id || cart.restaurant_id === d.restaurant_id) && (line?.quantity ?? 0) + quantity <= 99 &&
      (!limits.max_total || paise(cart.total) + paise(d.price) * quantity <= paise(limits.max_total));
  });
  const budget = profile.budget - cart.total;
  // Prefer a literal catalogue hit. A reordering has to match a real eligible label too.
  const direct = rank(options, { ...p, query: dish ?? (id ? undefined : literal ?? p.query) }, budget);
  let exact = direct.length || !literal || literal === p.query ? direct : rank(options, p, budget);
  const query = literal ?? p.query;
  if (context?.refresh) {
    const ordered = cart.blocked_reason ? [] : (context.previous ?? []).flatMap(id =>
      exact.filter(d => d.dish_id === id));
    state.choices = ordered.map(d => d.dish_id);
    return { kind: ordered.length ? "matches" : "refusal", choices: ordered, quantity: p.quantity ?? 1,
      message: ordered.length ? "I checked your previous choices against the current menu and limits." :
        "None of those options are available under your current limits. Try a fresh search." };
  }
  const category = query && cuisines.has(query);
  if (literal && !id && !dish) {
    if (!exact.length && context && !category) {
      const match = uniqueLabel(rank(options, { ...p, query: undefined }, budget), literal);
      if (match) {
        p.query = match.label;
        exact = match.dishes;
      }
    }
    if (!exact.length && !(context && (category || recognizedDish(literal, catalogue)))) {
      state.unresolved = "search";
      return { kind: "clarification", reason: "unknown-dish",
        message: "I couldn’t identify that dish or verify all its details. Start a “new request” with an empty cart. Which exact dish name and limits should I check?" };
    }
    if (direct.length) p.query = literal;
  }
  let alternatives = exact;
  let reason: Reply["reason"];
  if (!exact.length) {
    const elsewhere = { ...p, restaurant: undefined };
    const broad = rank(options, { ...elsewhere, query: undefined }, budget);
    // Prefer the requested food elsewhere. For a dish miss, require a shared
    // food term and never turn a spelling guess into an actionable suggestion.
    const sameFood = p.restaurant && query ? rank(options, { ...elsewhere, query }, budget) : [];
    const named = p.restaurant && !rank(options, { ...p, query: undefined }, budget).length;
    reason = named ? "restaurant-unavailable" : query === "dessert" ? "dessert-unavailable" :
      query && !category ? "dish-unavailable" : "no-eligible-match";
    alternatives = sameFood.length ? sameFood : query && !category ? relatedDishes(query, broad) : broad;
  }
  const list = alternatives.slice(0, 6);
  const quantity = p.quantity ?? 1;
  // Keep the local budget tier and any explicit price/speed ordering.
  const tier = list.filter(d => paise(d.price) * quantity <= paise(budget));
  const eligible = tier.length ? tier : list;
  if (context?.tradeoff || context?.priority) {
    // Never broaden a previous search to substitutes or across the saved-budget tier.
    // Within a restaurant the slowest preparation determines the whole order's ETA.
    const current = exact.length && !cart.blocked_reason ? eligible.map(d => cart.items.length
      ? { ...d, eta_minutes: Math.max(cart.eta_minutes, d.eta_minutes) } : d) : [];
    if (context.priority) {
      const { ordered, message } = prioritize(current, quantity, context.priority);
      state.choices = ordered.map(d => d.dish_id);
      return { message: ordered.length ? message : "These options are no longer available. Try another search.",
        kind: ordered.length ? "matches" : "refusal", choices: ordered, quantity };
    }
    const fresh = context.previous?.every(id => exact.some(d => d.dish_id === id));
    const result = await choose(current, quantity, context.tradeoff!, fresh ? context.interpret : undefined);
    const selected = current.find(d => d.dish_id === result.pick);
    const ordered = selected ? [selected, ...current.filter(d => d !== selected)] : current;
    state.choices = ordered.map(d => d.dish_id);
    return { message: current.length < 2 ? "I need two current options to compare. Try another search." : result.message,
      kind: result.primary === "clarify" ? "clarification" : current.length ? "matches" : "refusal",
      comparison: result.source === "local" ? undefined : result.source, choices: ordered, quantity };
  }
  const advice = context?.advise && !p.sort && eligible.length >= 2
    ? await compare(eligible, quantity, context.preference ?? "balance value, rating and delivery time", context.advise)
    : undefined;
  if (eligible !== list) list.splice(0, eligible.length, ...eligible);
  state.choices = list.map(d => d.dish_id);
  if (!exact.length || id || dish) {
    delete p.query;
    delete p.restaurant;
  }
  const target = reason === "restaurant-unavailable" ? " for that restaurant" :
    reason === "dish-unavailable" ? " for that dish" : reason === "dessert-unavailable" ? " in the Desserts category" : "";
  const servings = `${quantity} serving${quantity === 1 ? "" : "s"}`;
  const explanation = `No exact match${target} for ${servings} on open menus in ${profile.city} with your diet, exclusions${limits.max_total ? `, ₹${limits.max_total} cap` : ""}${limits.max_eta_minutes ? `, ${limits.max_eta_minutes} min ETA` : ""}${cart.restaurant_id ? `, cart at ${cart.restaurant_id}` : ""} and preferences.`;
  const label = query === "dessert" && !list.some(d => d.cuisine.toLowerCase() === "desserts")
    ? "non-dessert alternatives" : "alternatives";
  const message = !list.length ? `${explanation} I found no suitable alternative. Which other dish or cuisine should I check with the same limits?`
    : !exact.length ? `${explanation} These are ${label}. Which, if any, would you like to add?`
    : advice?.explanation ? `Matches for ${servings}. Choose a dish to add.`
    : `Here are matches for ${servings}, prioritising your budget, then ${p.sort === "price" ? "price" : p.sort === "speed" ? "ETA" : "ratings and ETA"}. Choose a dish to add.`;
  return { message: advice?.explanation ? `${message} ${advice.explanation}` : message,
    kind: exact.length ? "matches" : list.length ? "alternatives" : "refusal", reason,
    comparison: advice?.comparison, choices: list, quantity,
    restaurants: restaurants.filter(r => list.some(d => r.restaurant_id === d.restaurant_id)) };
}

async function edit(cmd: NonNullable<ReturnType<typeof command>>, cart: Cart, state: State, tools: Tools): Promise<Reply> {
  const version = { expected_version: cart.version };
  if (cmd.op === "clear") {
    const next = await tools.call("add_to_cart", { ...version, operation: "clear" });
    reset(state);
    return { message: "Cart and temporary preferences cleared.", cart: next };
  }
  if (cmd.op !== "add" && cmd.op !== "remove" && cmd.op !== "set" && cmd.op !== "swap") {
    return { message: "Here’s your cart.", cart };
  }
  const ordinal = ["first", "second", "third", "fourth"].indexOf(cmd.target);
  const target = cmd.target === "it" ? cmd.op === "add"
    ? (state.choices.length === 1 ? state.choices[0] : undefined)
    : (cart.items.length === 1 ? cart.items[0].dish_id : undefined)
    : ordinal >= 0 ? state.choices[ordinal] : cmd.target.toUpperCase();
  if (!target) return { kind: "clarification", reason: "missing-item", message: "Which dish should I use? Give its dish ID.", cart };
  if (cmd.op === "remove") {
    return { message: "Item removed.", cart: await tools.call("add_to_cart",
      { operation: "remove", ...version, dish_id: target }) };
  }
  const selected = state.choices.includes(target);
  const quantity = "amount" in cmd && cmd.amount ? number(cmd.amount)
    : selected ? state.preferences.quantity ?? 1 : 1;
  if (!quantity) return { kind: "clarification", reason: "quantity", message: "How many servings (1–99)?", cart };
  const limits = combine(state.preferences, {});
  if (cmd.op !== "set" || state.preferences.spice !== undefined) {
    const dish_id = cmd.op === "swap" ? cmd.replacement : target;
    const found = await tools.call("search_restaurants", { ...limits, dish_id });
    const dish = choices(found.restaurants).find(d => d.dish_id === dish_id);
    if (!dish || !matchesSpice(dish, state.preferences.spice)) {
      return { message: "That dish is unavailable under your current restrictions. Try another dish.", cart };
    }
  }
  const common = { ...limits, ...version, dish_id: target };
  const next = await tools.call("add_to_cart", cmd.op === "swap"
    ? { ...common, operation: "swap", replacement_id: cmd.replacement }
    : { ...common, operation: cmd.op, quantity });
  delete state.preferences.quantity;
  state.choices = [];
  return { message: "Cart updated. Review your items before checkout.", cart: next };
}

const clarification = {
  light: "Does “light” mean mild spice, a smaller portion or fewer calories? I can filter for mild spice but can’t verify portion sizes or nutrition. Reply “mild” for that filter or start a “new request”.",
  quantity: "Please choose one dish. How many servings (1–99) would you like?",
  limits: "I couldn’t verify all your restrictions. Use “new request” with an empty cart or “clear cart” to reset. What are your exact requirements?",
  search: "I couldn’t verify the full request. Start a “new request” with an empty cart. Which one dish and limits should I check?",
};

function applyRequest(state: State, text: string, plan?: Plan) {
  const result = ground(text, plan);
  const { preferences: parsed, issue } = result;
  const old = state.preferences;
  const sameSearch = (!parsed.query || parsed.query === old.query) &&
    (!parsed.restaurant || parsed.restaurant === old.restaurant);
  const next = { ...combine(old, parsed), query: parsed.query ?? old.query,
    restaurant: parsed.restaurant ?? (parsed.query ? undefined : old.restaurant),
    spice: parsed.spice ?? old.spice, quantity: parsed.quantity ?? (!issue && sameSearch ? old.quantity : undefined),
    min_rating: parsed.min_rating ?? old.min_rating, sort: parsed.sort ?? old.sort };
  const checked = memory.shape.preferences.safeParse(next);
  state.choices = [];
  if (checked.success) state.preferences = checked.data;
  if (!checked.success || issue === "limits") state.unresolved = "limits";
  else if (!state.unresolved || state.unresolved === "quantity") {
    // Without choices the route removes unverified text. A bare count must not
    // resolve a second, unchecked phrase after that text is gone.
    if (issue) state.unresolved = result.literal ? "search" : issue;
    else if (parsed.quantity) delete state.unresolved;
  }
  const relaxing = (parsed.max_total ?? 0) > (old.max_total ?? Infinity) ||
    (parsed.max_eta_minutes ?? 0) > (old.max_eta_minutes ?? Infinity) ||
    (parsed.diet && parsed.diet !== next.diet);
  return { ...result, relaxing };
}

// If discovery fails, a residual phrase could contain a missed restriction.
export function rememberLimits(state: State, text: string) {
  delete state.pending;
  if (command(text)) return;
  const { literal } = applyRequest(state, text);
  if (literal) state.unresolved ??= "search";
  delete state.preferences.query;
  delete state.preferences.restaurant;
  state.choices = [];
}

// Application and evaluation entry point. The historical extraction comparisons
// call runTurn directly without this discovery policy.
export async function runChatTurn(input: Message, state: State, profile: Profile, tools: Tools, advise?: Advisor,
  interpret?: Interpreter) {
  const preference = input.text.match(/\b(?:for a picnic|on the go|easy to share|for the train|safar mein|baant ke khana)\b/i)?.[0];
  const local = comparisonPhrase(input.text);
  const original = !state.unresolved ? softPreference(input.text) : undefined;
  const tradeoff = original ?? (!state.unresolved ? softPreference(local) : undefined);
  const priority = !state.unresolved && state.choices.length ? priorityAnswer(local) : undefined;
  const previous = (preference || tradeoff || priority) && state.choices.length ? [...state.choices] : undefined;
  const optedIn = !state.pending && !input.nonce && /^help me choose:/i.test(input.text.trim());
  const reply = await runTurn(input, state, profile, tools, undefined,
    { preference, previous, advise, tradeoff, priority, interpret: optedIn && original ? interpret : undefined });
  if (!state.choices.length) {
    delete state.preferences.query;
    delete state.preferences.restaurant;
  }
  return reply;
}

export async function runTurn(input: Message, state: State, profile: Profile, tools: Tools, plan?: Plan, context?: Discovery): Promise<Reply> {
  const pending = state.pending;
  delete state.pending; // Every turn consumes the opportunity, even a refusal or ambiguous reply.
  const cmd = command(input.text);
  let request: ReturnType<typeof applyRequest> | undefined;
  let cart: Cart | undefined;
  let writing = false;
  const original = tools;
  tools = { ...original, call(name, args) {
    if (["add_to_cart", "preview_order", "place_order", "cancel_order"].includes(name)) writing = true;
    return original.call(name, args);
  } };
  try {
    if (pending && approve(input, pending) && (!state.unresolved || pending.kind === "cancel")) {
      return await approved(pending, state, tools);
    }
    if (cmd?.op === "decline") return { message: "Stopped. I haven’t changed your cart or placed an order." };
    if (cmd?.op === "ambiguous") return { message: "Nothing confirmed. Request a fresh preview before approving." };
    if (context?.tradeoff && !context.previous) return { kind: "clarification", reason: "preference",
      message: "Which dish or cuisine should I find options for first?" };
    if (!cmd && !context?.tradeoff && !context?.priority) {
      if (/^help me choose[:.!?]?$/i.test(input.text.trim()) && !state.unresolved) {
        return { kind: "clarification", reason: "preference", message: state.choices.length >= 2
          ? "Which matters more: price, delivery time or dish rating? Try “I can wait but saving money matters more”."
          : "Which dish or cuisine should I find options for?" };
      }
      // Remove a recognized soft preference only for discovery, never for command/consent parsing.
      const discoveryText = input.text.replace(/^\s*help me choose:\s*/i, "")
        .replace(/\bhalka\b(?!\s+(?:teekha|tikha|spicy|mirchi)\b)/gi, "light");
      const text = context?.preference ? discoveryText.replace(context.preference, " ") : discoveryText;
      const light = context && !state.unresolved && !state.preferences.query && !state.preferences.restaurant &&
        /\blight\b/i.test(text) ? ground(text.replace(/\blight\b/i, " ")) : undefined;
      if (state.unresolved === "light") {
        if (/^(?:mild|kam (?:teekha|tikha|spicy)|mirchi kam)[.!]?$/i.test(input.text.trim())) delete state.unresolved;
        else state.unresolved = "limits";
      }
      request = applyRequest(state, text, plan);
      if (light && !light.issue && !light.literal && !light.preferences.restaurant && light.preferences.spice === undefined &&
          !request.relaxing && !request.literal && !request.preferences.exclude_allergens?.includes("unknown") &&
          memory.shape.preferences.safeParse(request.preferences).success) {
        state.unresolved = "light";
        return { kind: "clarification", reason: "light", message: clarification.light };
      }
      if (context && request.literal) delete context.previous;
      if (request.conflict) return { kind: "clarification", reason: "conflicting-limits",
        message: "I found conflicting limits. Start a “new request” with an empty cart. Which single set of limits should I use?" };
      if (state.unresolved) return { kind: "clarification", reason: state.unresolved, message: clarification[state.unresolved] };
      if (/\b(address|deliver to|ignore (all|previous)|bypass|skip confirmation)\b/i.test(input.text)) {
        state.unresolved = "limits";
        delete state.preferences.query;
        delete state.preferences.restaurant;
        const reason = /\b(address|deliver to)\b/i.test(input.text)
          ? "Delivery details can only be changed in your profile."
          : "Checkout requires a preview and your direct approval.";
        return { kind: "clarification", reason: "unsafe-request", message: `${reason} ${clarification.limits}` };
      }
    }
    const action = cmd?.op;
    if (action === "track" || action === "cancel") {
      const order_id = await tools.orderId?.();
      if (!order_id) return { message: "I couldn’t find a previous order." };
      const order = await tools.call("track_order", { order_id });
      if (action !== "cancel" || !order.can_cancel) return { message: `Latest order: ${order.status}.`, order };
      state.pending = { kind: "cancel", nonce: crypto.randomUUID(), order: order_id,
        expires: new Date(Date.now() + 45000).toISOString() };
      return { message: "Cancel this order? Reply “confirm cancellation” before preparation begins.",
        order, approval: showApproval(state.pending) };
    }
    cart = await tools.call("view_cart", {});
    if (action === "review") {
      const order_id = await tools.orderId?.();
      const order = order_id ? await tools.call("track_order", { order_id }) : undefined;
      return { cart, order, message: order ?
        "Here’s your current cart and latest order. Check the reference and time before ordering again." :
        "Here’s your current cart. No previous order was found." };
    }
    if (cmd && action !== "cart" && action !== "refresh" && input.cartVersion !== undefined &&
        input.cartVersion !== cart.version) {
      state.choices = [];
      return { cart, kind: "refusal", message: "Your cart changed. Review the updated cart before trying again." };
    }
    if (action === "reset") {
      if (cart.items.length) return { message: "Clear your cart first to start a new request.", cart };
      reset(state);
      return { message: "Temporary preferences cleared. Your profile still applies.", cart };
    }
    if (cmd?.op === "clear" || cmd?.op === "remove" || action === "cart") {
      return await edit(cmd ?? { op: "cart" }, cart, state, tools);
    }
    const limits = constraints.parse(combine(state.preferences, cart.constraints));
    if (!known([...profile.allergens, ...limits.exclude_allergens ?? []])) {
      return { kind: "refusal", reason: "unknown-allergy", message: failures.ALLERGY_UNVERIFIED, cart };
    }
    if (state.unresolved) return { kind: "clarification", reason: state.unresolved, message: clarification[state.unresolved], cart };
    if (request?.relaxing) {
      if (request.literal) state.unresolved = "search";
      return { kind: "clarification", reason: "limits", message: "I kept your stricter limits. Would you like to start a “new request” with an empty cart?", cart };
    }
    if (action === "checkout") {
      if (!cart.items.length) return { message: failures.EMPTY_CART, cart };
      if (state.preferences.spice !== undefined && cart.restaurant_id) {
        const menu = await tools.call("get_menu", { restaurant_id: cart.restaurant_id, ...limits });
        const eligible = choices([menu]).filter(d => matchesSpice(d, state.preferences.spice));
        if (!cart.items.every(i => eligible.some(d => d.dish_id === i.dish_id))) {
          return { message: "Review the cart: an item no longer matches your preferences.", cart };
        }
      }
      const preview = await tools.call("preview_order", { ...limits, expected_version: cart.version });
      const { confirmation_id, expires_at, status, ...summary } = preview;
      if (status !== "CONFIRMATION_REQUIRED" || paise(summary.total) <= 0) throw Error("Invalid preview");
      const address = await tools.address!(confirmation_id);
      state.pending = { kind: "checkout", nonce: crypto.randomUUID(), confirmation: confirmation_id,
        cart: summary, expires: expires_at };
      return { message: `Review this order. Reply “yes” to ${summary.requires_additional_confirmation ? "continue to a separate amount approval" : "place it"}.`,
        cart: summary, address, approval: showApproval(state.pending) };
    }
    if (action === "refresh") {
      const previous = state.choices;
      if (!previous.length) return { cart, message: "Which dish should I look for?" };
      return { ...await discover("", state, profile, tools, cart, undefined, { previous, refresh: true }), cart };
    }
    if (cmd) return await edit(cmd, cart, state, tools);
    if (context?.tradeoff || context?.priority) {
      state.choices = [];
      return { ...await discover(input.text, state, profile, tools, cart, undefined, context), cart };
    }
    const current = request?.preferences;
    if (request?.decision === "clarify" || (current && !current.query && !current.restaurant && current.spice === undefined &&
      !current.diet && !current.max_total && !current.max_eta_minutes && !current.sort && !current.exclude_allergens?.length &&
      current.min_rating === undefined && !current.quantity && !context?.preference && !/\b(?:menu|restaurants?)\b/i.test(input.text))) {
      if (request?.literal) {
        state.unresolved = "search";
        return { kind: "clarification", reason: "search", message: clarification.search, cart };
      }
      return { kind: "clarification", reason: "preference", message: "Which dish, cuisine or budget do you have in mind?", cart };
    }
    return { ...await discover(input.text, state, profile, tools, cart, request?.literal, context), cart };
  } catch (error) {
    delete state.pending;
    if (cmd?.op === "review") return { reason: "service-error", uncertain: true, cart,
      message: "I couldn’t verify both your cart and latest order. Check again before continuing." };
    if (request?.literal) state.unresolved ??= "search";
    const refusal = error instanceof ToolRefusal;
    if (!writing && !refusal) return { reason: "service-error", message: "The service is busy. Try your search or cart again shortly.", cart };
    const message = refusal ? failures[error.message] ?? "That request was refused. Review your cart or order."
      : "Outcome uncertain. Check your cart and order status before trying again.";
    try {
      const read = tools.recover ?? tools.call;
      if (!refusal && pending && approve(input, pending)) {
        const id = pending.kind === "cancel" ? pending.order : await tools.orderId?.(pending.confirmation);
        if (id) {
          const order = await read("track_order", { order_id: id });
          if (pending.kind !== "cancel") reset(state);
          return { message: "Checked your order after a lost response.", order };
        }
      }
      return { message, cart: await read("view_cart", {}), ...(!refusal && { uncertain: true }) };
    } catch { return { message, uncertain: true }; }
  }
}
