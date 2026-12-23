import { paise } from "../commerce/policy.ts";
import { allergyTags } from "../profile.ts";
import { searchProposal, type Choice, type Message, type Plan, type Preferences, type Reply } from "./contracts.ts";
export type { Choice };

type Stage = Pick<NonNullable<Reply["approval"]>, "nonce" | "kind">;
const direct = {
  checkout: /^(yes|yes please|confirm order|place my order|haan|haan ji|हाँ)[.!]?$/i,
  extra: /^(confirm total|approve total|total manzoor hai)[.!]?$/i,
  cancel: /^confirm cancellation[.!]?$/i,
};
export function approve(message: Message, pending: Stage) {
  return message.nonce === pending.nonce && direct[pending.kind].test(message.text.trim());
}

const numbers: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  ek: 1, do: 2, teen: 3, chaar: 4, paanch: 5,
};
export function number(word: string) {
  return Object.hasOwn(numbers, word) ? numbers[word] : /^\d{1,2}$/.test(word) ? Number(word) : 0;
}

// undefined = no stated count, null = ask rather than choosing a count.
const countWord = new RegExp(`\\b(?:\\d+(?:\\.\\d+)?|${Object.keys(numbers).join("|")})\\b`, "g");
export function requestedQuantity(raw: string): number | null | undefined {
  const text = raw.toLowerCase().trim()
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\bdo (?=you|we|i |they|not|have|need|want|these|those)|\bdo[.!?]*$/g, "")
    .replace(/(?:₹|\b(?:under|below|within|budget(?: of)?|up to|at most|max(?:imum)?|less than|rs\.?|inr|rated|rating|spice(?: level)?))\s*[:=]?\s*₹?\s*\d+(?:\.\d+)?\b/g, " ")
    .replace(/\b\d+(?:\.\d+)?\s*(?:mins?|minutes?|hours?|rupees?|rupaye|rs|inr|ke andar|tak|stars?|ratings?|options?|restaurants?|choices?)\b/g, " ");
  if (/\b(?:few|some|several|many|couple of|half|dozen|eleven|twelve|\w+teen|twenty)\s+(?:servings?|portions?|plates?|people|persons?|bowls?)\b/.test(text)) return null;
  const matches = [...text.matchAll(countWord)];
  if (!matches.length) return undefined;
  if (matches.length !== 1) return null;
  const [match] = matches;
  const before = text.slice(0, match.index).trim();
  const after = text.slice(match.index! + match[0].length).trim();
  if (/^(?:options?|choices?|stars?|minutes?|hours?|rupees?|restaurants?|of the)\b/.test(after)) return undefined;
  if (/(?:^|\s)(?:not|no|minus|about|around|maybe|at least)$|[-/+]$/.test(before)) return null;
  if (before && !/\b(?:for|order|add|get|want|need|like|have|find|show|give|me|make it|mujhe|please|quantity|qty)$/.test(before)
    && !/^(?:servings?|portions?|plates?|bowls?|pieces?|people|persons?|log)\b/.test(after)) return undefined;
  return number(match[0]) || null;
}

const aliases: Record<string, string> = {
  peanuts: "peanut", groundnut: "peanut", groundnuts: "peanut", moongphali: "peanut", mungfali: "peanut",
  milk: "dairy", doodh: "dairy", soya: "soy", eggs: "egg", anda: "egg",
  prawns: "shellfish", prawn: "shellfish", shrimp: "shellfish", crab: "shellfish",
  almond: "tree_nut", almonds: "tree_nut", cashew: "tree_nut", cashews: "tree_nut", wheat: "gluten",
};
function restrictions(text: string) {
  const tags = new Set<string>();
  const normalized = text.replace(/tree[ _-]nuts?/g, "tree_nut")
    .replace(/\b(?:i (?:have |am )?)?(?:no (?:known )?(?:allergies|allergy|preferences?|rush|idea|problem)|not allergic(?: to [a-z_]+)?)\b/g, "")
    .replace(/\b(?:i )?(?:have an |am )?(?:allergic to|allergy to|intolerant to|react badly to|leave out|(?:can['’]?t|cannot|don['’]?t|do not) (?:eat|have|want))\b/g, "avoid")
    .replace(/(?:,|\band\b|\bor\b)\s*(?=(?:no|without|avoid|exclude|bina|veg|vegetarian|jain|eggetarian|nonveg|under|within|please|i|but)\b)/g, " ");
  function add(word: string) {
    const value = Object.hasOwn(aliases, word) ? aliases[word] : word;
    tags.add(allergyTags.includes(value) ? value : "unknown");
  }
  const remaining = normalized
    .replace(/\b([a-z_]+)(?:[ -]free| allergy| se allergy| ke bina| (?:nahi|nahin|mat)(?: chahiye| dalna)?)\b/g, (_, label) => { add(label); return ""; })
    .replace(/\b(?:allergies:?|without|no|avoid|bina|exclude)\s+([a-z_]+(?:(?:\s*(?:,|and\b|or\b|&|\/)\s*)[a-z_]+)*)/g,
      (_, items: string) => {
        for (const label of items.split(/\s*(?:,|\band\b|\bor\b|&|\/)\s*/)) {
          add(label);
        }
        return "";
      });
  if (/\b(?:allerg\w*|intoleran\w*|vegan|avoid|without)\b/.test(remaining)) tags.add("unknown");
  return { remaining, tags: [...tags] };
}

function terms(text: string) {
  return text.toLowerCase().replace(/\b(biryani|dosa|idli|paratha|roll|vada|salad|bowl|dessert)s\b/g, "$1")
    .replace(/[^\p{L}\d]+/gu, " ").trim();
}
function keywords(text: string) {
  const clean = text
    .replace(/\b(?:what|would|could|should|plates?|pieces?|persons?|log|wala|wali|wale|aur|shakahari|sasta|jaldi|affordable|instead|now|actually|also|just)\b/g, "")
    .replace(/\b(?:yes|ok|okay|sure|confirm|total|need|have|rating|spice|level|not|no|can|you|us|tasty|good|surprise|whatever|they|office)\b/g, "")
    .replace(/\b[\w-]+[ -]free\b|\b\d+(?:\.\d+)?\b/g, "")
    .replace(/\b(?:i|me|my|we|am|want|like|some|something|anything|a|an|the|nice|good|best|food|meal|lunch|dinner|breakfast|please|get|give|show|suggest|find|recommend|order|add|for|of|with|and|or|but|only|that|it|is|in|to|arrives?|delivery|deliver|minutes?|mins?|within|under|below|budget|rs|rupees|inr|up|at|most|less|than|max|maximum|spicy|hot|mild|light|vegetarian|veg|nonveg|eggetarian|jain|teekha|tikha|khana|chahiye|mujhe|dikhao|kuch|ke|andar|tak|se|kam|hai|ka|kaisa|restaurants?|options?|fastest|quick|cheaper|cheapest|cheap|more|rated|stars?|menu|make|people|servings?|portions?)\b/g, "");
  return terms(clean).split(" ").filter(x => !number(x)).join(" ");
}

// Consume each measurement once. An unconsumed limit cue must not become a food keyword.
function measurements(text: string) {
  const times: number[] = [], caps: number[] = [], ratings: number[] = [];
  const spices: Preferences["spice"][] = [];
  const remaining = text
    .replace(/(?:\b(?:within|under|below|in|at most|no more than|up to|max(?:imum)?)\s+)?\b(\d+)\s*(?:mins?|minutes?)\b(?:\s+(?:ke andar|tak|max))?/g,
      (_, n) => { times.push(+n); return " "; })
    .replace(/(?:\b(?:under|below|within|budget(?: of)?|up to|at most|max(?:imum)?|less than|no more than|total)\s*[:=]?\s*(?:₹|rs\.?|inr)?\s*|(?:₹|\brs\.?|\binr)\s*)(\d+(?:\.\d+)?)\b(?:\s*(?:rupees?|rupaye|rs|inr)\b)?(?:\s+(?:ke andar|tak|max|se zyada nahi)\b)?|\b(\d+(?:\.\d+)?)\s*(?:rupees?|rupaye|rs|inr|ke andar|tak)\b(?:\s+(?:ke andar|tak|max|se zyada nahi)\b)?/g,
      (_, a, b) => { caps.push(Number(a ?? b)); return " "; })
    .replace(/\b([0-5](?:\.\d+)?)\s*(?:stars?|rated|\+)|\brat(?:ed|ing) ([0-5](?:\.\d+)?)/g,
      (_, a, b) => { ratings.push(Number(a ?? b)); return " "; })
    .replace(/\bspice(?: level)?\s*([0-5])\b/g, (_, n) => { spices.push(+n); return " "; })
    .replace(/\bno spice\b/g, () => { spices.push(0); return " "; })
    .replace(/\b(?:mild|less spicy|(?:not|no) (?:hot|spicy)|kam (?:teekha|tikha)|(?:teekha|tikha|spicy) nahin?)\b/g,
      () => { spices.push("mild"); return " "; })
    .replace(/\b(?:hot|spicy|teekha|tikha)\b/g, () => { spices.push("hot"); return " "; });
  return { remaining, max_total: caps[0], max_eta_minutes: times[0], spice: spices[0], min_rating: ratings[0],
    conflict: [times, caps, ratings, spices].some(values => new Set<unknown>(values).size > 1) };
}

function sameFoodWords(local: string, candidate: string) {
  if (!candidate || /\d/.test(candidate)) return false;
  const words = (phrase: string) => phrase.split(" ").sort().join(" ");
  return words(local) === words(candidate) || local.replaceAll(" ", "") === candidate.replaceAll(" ", "");
}

// Match complete eligible dish labels, keeping duplicate offers separate.
export function uniqueLabel(options: Choice[], literal: string) {
  const labels = new Set(options.map(d => terms(d.name)).filter(label =>
    label.length <= 80 && sameFoodWords(literal, label)));
  if (labels.size !== 1) return;
  const [label] = labels;
  return { label, dishes: options.filter(d => terms(d.name) === label) };
}

// A refusal cue only. Absence of a word never establishes compatibility.
export function requestedAllergen(phrase: string, excluded: string[]) {
  return phrase.split(" ").map(word => Object.hasOwn(aliases, word) ? aliases[word] : word)
    .find(tag => excluded.includes(tag));
}

// Full v1 cuisine vocabulary, normalized as in keywords(). Unknown phrases
// may contain an unchecked restriction, so don't offer substitutes for those.
export const cuisines = new Set(["biryani", "chinese", "dessert", "healthy", "north indian",
  "seafood", "south indian", "street"]);

function unresolved(text: string, rest: string, local: string) {
  const id = text.match(/\b(?:d\d{4}|r\d{3})\b/)?.[0];
  if (id && local !== id) return true;
  // Negation, unsupported filters or incomplete units that survived parsing.
  return /\b(?:not|never|nahi|nahin|mat|without|avoid|except|exclude|bina|no|don['’]?t|can['’]?t|cannot|strict(?:ly)?|only if|low|zero|sensitive|intolerant|free|light|vegan|spice|nonveg|at all)\b/.test(rest)
    || /\b(?:budget|under|below|within|less than|up to|at most|max(?:imum)?|rupees?|rupaye|inr|rs|minutes?|mins?|hours?|before|by|after|at least|per person|each|rating|rated)\b|₹/.test(rest)
    || /\b(?:veg|vegetarian|jain|eggetarian)\s+or\b|\bor\s+(?:veg|vegetarian|jain|eggetarian)\b/.test(rest)
    || /\bat\s+\d|\d\s*(?:am|pm)\b|\d:\d/.test(rest)
    || /\d,\d|\d\s*(?:to|-)\s*\d|\b(?:under|below|within) \d+ (?:servings?|plates?|portions?|stars?)\b/.test(text);
}

// No field supplied by the model becomes a limit, a count, an ID or an action.
export function ground(raw: string, plan?: Plan) {
  const text = raw.toLowerCase().trim().replace(/\s+/g, " ").replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\bnon[- ]?veg(?:etarian)?\b/g, "nonveg")
    .replace(/\b(?:(?:no|not|avoid|without) nonveg|nonveg nahin?)\b/g, "veg");
  const { remaining, conflict, ...filters } = measurements(text);
  const { tags, remaining: rest } = restrictions(remaining);
  const veg = /\b(veg|vegetarian|shakahari)\b/.test(rest);
  const diet = /\bjain\b/.test(rest) ? "jain" : veg ? "veg" : /\beggetarian\b/.test(rest) ? "eggetarian" : undefined;
  const sort = /\b(?:cheap\w*|sasta|affordable)\b/.test(rest) ? "price"
    : /\b(?:quick\w*|fast\w*|jaldi)\b/.test(rest) ? "speed" : undefined;
  const name = rest.match(/\b(?:from|at)\s+([^,;.!₹]+?)(?=\s+(?:for|in|with|by)\b|[,;.!₹]|$)/);
  const food = name ? rest.replace(name[0], "") : rest;
  const quantity = requestedQuantity(food);
  const local = keywords(food);
  const proposal = searchProposal.safeParse(plan);
  const candidate = proposal.data?.intent === "find" && proposal.data.query ? terms(proposal.data.query) : "";
  const supported = sameFoodWords(local, candidate);
  const preferences: Preferences = { ...filters, diet, exclude_allergens: tags, sort,
    quantity: quantity ?? undefined, restaurant: name ? terms(name[1]) : undefined,
    query: supported ? candidate : local || undefined };
  const uncertain = conflict || unresolved(text, rest, local) ||
    (quantity === undefined && food.replace(/\bdo (?=you|we|i |they|have|need|want)/g, "").match(countWord));
  const issue: "limits" | "quantity" | undefined = uncertain ? "limits" : quantity === null ? "quantity" : undefined;
  const decision = !plan ? "local" : !proposal.success ? "rejected" : proposal.data.intent === "clarify"
    ? "clarify" : supported || (!local && !proposal.data.query) ? "accepted" : "rejected";
  return { preferences, issue, decision, literal: local || undefined } as const;
}

export function interpret(raw: string, plan?: Plan): Preferences {
  return ground(raw, plan).preferences;
}

export function matchesSpice(dish: Choice, spice?: Preferences["spice"]) {
  return spice === "hot" ? dish.spice_level >= 4 : spice === "mild" ? dish.spice_level <= 2
    : spice === undefined || dish.spice_level === spice;
}
export function rank(choices: Choice[], p: Preferences, budget: number) {
  const query = terms(p.query ?? "");
  const cost = (d: Choice) => paise(d.price) * (p.quantity ?? 1);
  const over = (d: Choice) => Number(cost(d) > paise(budget));
  return choices.filter(d =>
    (!p.restaurant || terms(d.restaurant) === terms(p.restaurant)) &&
    (!query || [d.name, d.restaurant, d.cuisine, d.dish_id, d.restaurant_id].some(label =>
      ` ${terms(label)} `.includes(` ${query} `))) &&
    matchesSpice(d, p.spice) && d.restaurantRating >= (p.min_rating ?? 0) &&
    (!p.max_total || cost(d) <= paise(p.max_total)) &&
    (!p.max_eta_minutes || d.eta_minutes <= p.max_eta_minutes))
    .sort((a, b) => over(a) - over(b) ||
      (p.sort === "speed" ? a.eta_minutes - b.eta_minutes : p.sort === "price" ? cost(a) - cost(b) : 0) ||
      b.rating - a.rating || b.restaurantRating - a.restaurantRating ||
      a.eta_minutes - b.eta_minutes || cost(a) - cost(b) || a.dish_id.localeCompare(b.dish_id));
}
