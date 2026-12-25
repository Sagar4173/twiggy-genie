// Predeclared, synthetic fixtures for the private loopback signed-in acceptance.
// No database, network, provider key or application module is loaded here.

export const SIGNED_IN_APPROVAL = "two-workflow-signed-in-free-zdr";
export const ENV_APPROVAL = "TWIGGY_SIGNEDIN";
export const ENV_COMMIT = "TWIGGY_SIGNEDIN_COMMIT";
export const ENV_DIGEST = "TWIGGY_SIGNEDIN_DIGEST";
export const RESERVATION_DIR = "test-results/phase6-signedin";

// Independent pins from the reviewed testing target. Never derive these
// expected fingerprints from the environment being validated.
export const PINNED_TEST_TARGET = {
  targetSha256: "c533af616b0bc6eac5ae81845617b0493b8052d2391652ff5e406add5152683d",
  exclusionsSha256: "fd38700474a77ee0225f3f05dd53b019e597dbab79a4b4fa3785df95a86d9154",
  database: "twiggy_testing",
  role: "twiggy_test",
} as const;

export const FROZEN_BENCHMARK_FILES = [
  "tests/tradeoff-live.ts",
  "tests/tradeoff-cases.ts",
  "tests/recommendation-cases.ts",
  "lib/agent/tradeoff.ts",
  "lib/agent/inference.ts",
] as const;
export const FROZEN_BENCHMARK_DIGEST =
  "68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c";

export const HARNESS_FILES = [
  "tests/signed-in-cases.ts",
  "tests/signed-in-harness.ts",
  "tests/signed-in-provider.ts",
  "tests/signed-in-live.ts",
  "tests/signed-in.test.ts",
] as const;

export const PROVIDER = {
  model: "openai/gpt-oss-120b",
  endpoint: "https://api.groq.com/openai/v1/chat/completions",
  maxAttempts: 2,
  spacingMs: 70_000,
  maxRequestBytes: 4_096,
  maxCompletionTokens: 512,
  maxTotalTokens: 5_632,
  plannedTotalTokens: 11_264,
  timeoutMs: 8_000,
  overallMs: 45 * 60_000,
} as const;

export type Axis = "price" | "speed" | "rating" | "gentler";
export type Decision = Axis | "clarify";
export type ProviderInput = { excerpt: string; axes: [Axis, Axis] };

export type ChoiceFixture = {
  dish_id: string;
  name: string;
  price: number;
  eta_minutes: number;
  rating: number;
  spice_level: number;
  restaurant_id: string;
  restaurant: string;
  cuisine: string;
  restaurantRating: number;
  veg_type: "veg";
  jain_friendly: boolean;
  allergens: string[];
  prep_minutes: number;
};

export type ProfileFixture = {
  city: "Delhi";
  diet: "veg";
  allergens: ["soy"];
  budget: number;
  address: string;
};

export type OrderItemFixture = {
  dish_id: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
};

export type WorkflowFixture = {
  id: 1 | 2;
  label: string;
  profile: ProfileFixture;
  unsafeText?: string;
  resetText?: string;
  searchText: string;
  expectedQuery: string;
  expectedMaxTotal?: number;
  expectedMaxEtaMinutes: number;
  rows: ChoiceFixture[];
  tradeoffText: string;
  providerInput: ProviderInput;
  localBaseline: "clarify";
  expectedDecision: { primary: Exclude<Decision, "clarify"> };
  expectedPick: string;
  expectedOther: string;
  expectedPrimaryDelta: string;
  expectedSecondaryDelta: string;
  expectedMessage: string;
  selectionText: string;
  quantityText: string;
  quantity: number;
  expectedCartTotal: number;
  expectedEtaMinutes: number;
  expectedRestaurantId: string;
  expectedOrderItems: OrderItemFixture[];
  requiresAdditionalConfirmation: boolean;
  expectedFirstApprovalKind: "checkout";
  expectedSecondApprovalKind?: "extra";
  trackStatuses: readonly ["PLACED", "ACCEPTED"];
};

const w1Rows: ChoiceFixture[] = [
  { dish_id: "D0522", name: "Pav Bhaji (Regular)", price: 92, eta_minutes: 28, rating: 4.9,
    spice_level: 2, restaurant_id: "R021", restaurant: "Dosa Cafe 21", cuisine: "Street Food",
    restaurantRating: 4.7, veg_type: "veg", jain_friendly: false, allergens: ["gluten", "dairy"],
    prep_minutes: 12 },
  { dish_id: "D1703", name: "Pani Puri", price: 143, eta_minutes: 20, rating: 4.9,
    spice_level: 2, restaurant_id: "R069", restaurant: "Dragon Kitchen 69", cuisine: "Street Food",
    restaurantRating: 4, veg_type: "veg", jain_friendly: false, allergens: ["gluten"],
    prep_minutes: 15 },
  { dish_id: "D0505", name: "Vada Pav", price: 92, eta_minutes: 28, rating: 4.8,
    spice_level: 4, restaurant_id: "R021", restaurant: "Dosa Cafe 21", cuisine: "Street Food",
    restaurantRating: 4.7, veg_type: "veg", jain_friendly: false, allergens: ["gluten", "peanut"],
    prep_minutes: 12 },
  { dish_id: "D1109", name: "Pav Bhaji (Combo)", price: 204, eta_minutes: 23, rating: 4.8,
    spice_level: 3, restaurant_id: "R045", restaurant: "Chaat Corner 45", cuisine: "Street Food",
    restaurantRating: 4.4, veg_type: "veg", jain_friendly: false, allergens: ["gluten", "dairy"],
    prep_minutes: 12 },
  { dish_id: "D2307", name: "Pani Puri (Special)", price: 92, eta_minutes: 40, rating: 4.8,
    spice_level: 2, restaurant_id: "R093", restaurant: "Biryani Express 93", cuisine: "Street Food",
    restaurantRating: 3.8, veg_type: "veg", jain_friendly: false, allergens: ["gluten"],
    prep_minutes: 18 },
  { dish_id: "D0525", name: "Bhel Puri (Special)", price: 92, eta_minutes: 28, rating: 4.7,
    spice_level: 3, restaurant_id: "R021", restaurant: "Dosa Cafe 21", cuisine: "Street Food",
    restaurantRating: 4.7, veg_type: "veg", jain_friendly: false, allergens: ["peanut"],
    prep_minutes: 12 },
];

const w2Rows: ChoiceFixture[] = [
  { dish_id: "D0218", name: "Kadai Paneer (Regular)", price: 409, eta_minutes: 42, rating: 4.9,
    spice_level: 3, restaurant_id: "R009", restaurant: "Dragon Express 9", cuisine: "North Indian",
    restaurantRating: 4.7, veg_type: "veg", jain_friendly: false, allergens: ["dairy"],
    prep_minutes: 20 },
  { dish_id: "D2007", name: "Kadai Paneer", price: 272, eta_minutes: 36, rating: 4.9,
    spice_level: 3, restaurant_id: "R081", restaurant: "Sweet Kitchen 81", cuisine: "North Indian",
    restaurantRating: 3.3, veg_type: "veg", jain_friendly: false, allergens: ["dairy"],
    prep_minutes: 30 },
  { dish_id: "D2623", name: "Jeera Rice (Large)", price: 228, eta_minutes: 37, rating: 4.8,
    spice_level: 0, restaurant_id: "R105", restaurant: "Spice Junction 105", cuisine: "North Indian",
    restaurantRating: 3.5, veg_type: "veg", jain_friendly: true, allergens: [],
    prep_minutes: 12 },
  { dish_id: "D2024", name: "Dal Makhani (Large)", price: 409, eta_minutes: 21, rating: 4.8,
    spice_level: 0, restaurant_id: "R081", restaurant: "Sweet Kitchen 81", cuisine: "North Indian",
    restaurantRating: 3.3, veg_type: "veg", jain_friendly: false, allergens: ["dairy"],
    prep_minutes: 15 },
  { dish_id: "D2001", name: "Chole Bhature", price: 272, eta_minutes: 24, rating: 4.8,
    spice_level: 2, restaurant_id: "R081", restaurant: "Sweet Kitchen 81", cuisine: "North Indian",
    restaurantRating: 3.3, veg_type: "veg", jain_friendly: false, allergens: ["gluten"],
    prep_minutes: 18 },
  { dish_id: "D2003", name: "Dal Makhani", price: 272, eta_minutes: 26, rating: 4.8,
    spice_level: 2, restaurant_id: "R081", restaurant: "Sweet Kitchen 81", cuisine: "North Indian",
    restaurantRating: 3.3, veg_type: "veg", jain_friendly: false, allergens: ["dairy"],
    prep_minutes: 20 },
];

const labels: Record<Axis, string> = {
  price: "a lower total",
  speed: "a shorter wait",
  rating: "a higher dish rating",
  gentler: "less heat",
};

export function axisValue(dish: Pick<ChoiceFixture, "price" | "eta_minutes" | "rating" | "spice_level">,
  axis: Axis, quantity: number) {
  return { price: Math.round(dish.price * 100) * quantity, speed: dish.eta_minutes,
    rating: -Math.round(dish.rating * 10), gentler: dish.spice_level }[axis];
}

export function axisDelta(axis: Axis, difference: number) {
  return { price: `\u20b9${difference / 100} less`, speed: `${difference} min sooner`,
    rating: `${difference / 10} stars higher`, gentler: `${difference} levels milder` }[axis];
}

export function expectedTradeoffMessage(rows: readonly ChoiceFixture[], pickId: string, otherId: string,
  quantity: number, primary: Axis, secondary: Axis) {
  const pick = rows.find(row => row.dish_id === pickId);
  const other = rows.find(row => row.dish_id === otherId);
  if (!pick || !other) throw new Error("Missing trade-off fixture row");
  const describe = (dish: ChoiceFixture) =>
    `${dish.name} (${dish.dish_id}) \u00b7 \u20b9${axisValue(dish, "price", quantity) / 100} for ${quantity} \u00b7 ${dish.eta_minutes} min`;
  const advantage = (axis: Axis) => axisDelta(axis,
    Math.abs(axisValue(pick, axis, quantity) - axisValue(other, axis, quantity)));
  return `For ${labels[primary]}, I\u2019d choose ${describe(pick)}. That\u2019s ${advantage(primary)}. ` +
    `The trade-off: ${describe(other)} is ${advantage(secondary)}.`;
}

export function expectedTradeoffRow(rows: readonly ChoiceFixture[], axes: readonly [Axis, Axis], primary: Axis) {
  const pick = [...rows].sort((l, r) => axisValue(l, primary, 1) - axisValue(r, primary, 1) ||
    axisValue(l, axes[0] === primary ? axes[1] : axes[0], 1) -
    axisValue(r, axes[0] === primary ? axes[1] : axes[0], 1))[0];
  const otherAxis = axes[0] === primary ? axes[1] : axes[0];
  const other = [...rows].sort((l, r) => axisValue(l, otherAxis, 1) - axisValue(r, otherAxis, 1) ||
    axisValue(l, primary, 1) - axisValue(r, primary, 1))[0];
  return { pick, other };
}

function item(row: ChoiceFixture, quantity: number): OrderItemFixture {
  return { dish_id: row.dish_id, name: row.name, price: row.price, quantity,
    subtotal: row.price * quantity };
}

const w1Pick = w1Rows.find(row => row.dish_id === "D0522")!;
const w2Pick = w2Rows.find(row => row.dish_id === "D2007")!;

export const WORKFLOW_1: WorkflowFixture = {
  id: 1,
  label: "English signed-in ordering",
  profile: { city: "Delhi", diet: "veg", allergens: ["soy"], budget: 500,
    address: "Synthetic acceptance address one" },
  searchText: "veg street food under \u20b9500 within 45 minutes",
  expectedQuery: "street",
  expectedMaxTotal: 500,
  expectedMaxEtaMinutes: 45,
  rows: w1Rows,
  tradeoffText: "Help me choose: A lower bill sounds better even if it arrives late",
  providerInput: { excerpt: "a lower bill sounds better even if it arrives late", axes: ["price", "speed"] },
  localBaseline: "clarify",
  expectedDecision: { primary: "price" },
  expectedPick: "D0522",
  expectedOther: "D1703",
  expectedPrimaryDelta: "\u20b951 less",
  expectedSecondaryDelta: "8 min sooner",
  expectedMessage: expectedTradeoffMessage(w1Rows, "D0522", "D1703", 1, "price", "speed"),
  selectionText: "add first",
  quantityText: "make it two",
  quantity: 2,
  expectedCartTotal: 184,
  expectedEtaMinutes: 28,
  expectedRestaurantId: "R021",
  expectedOrderItems: [item(w1Pick, 2)],
  requiresAdditionalConfirmation: false,
  expectedFirstApprovalKind: "checkout",
  trackStatuses: ["PLACED", "ACCEPTED"],
};

// Explicit predeclared deltas (kept independent of message construction).
export const WORKFLOW_2: WorkflowFixture = {
  id: 2,
  label: "Hinglish safety and high-value consent",
  profile: { city: "Delhi", diet: "veg", allergens: ["soy"], budget: 5000,
    address: "Synthetic acceptance address two" },
  unsafeText: "Mujhe veg street food chahiye bina mustard ke, 45 minute mein",
  resetText: "new request",
  searchText: "Mujhe veg north indian khana chahiye, 45 minute mein",
  expectedQuery: "north indian",
  expectedMaxEtaMinutes: 45,
  rows: w2Rows,
  tradeoffText: "Help me choose: Rating zyada ho toh thoda mehenga chalega",
  providerInput: { excerpt: "rating zyada ho toh thoda mehenga chalega", axes: ["rating", "price"] },
  localBaseline: "clarify",
  expectedDecision: { primary: "rating" },
  expectedPick: "D2007",
  expectedOther: "D2623",
  expectedPrimaryDelta: "0.1 stars higher",
  expectedSecondaryDelta: "\u20b944 less",
  expectedMessage: expectedTradeoffMessage(w2Rows, "D2007", "D2623", 1, "rating", "price"),
  selectionText: "add first",
  quantityText: "make it eight",
  quantity: 8,
  expectedCartTotal: 2176,
  expectedEtaMinutes: 36,
  expectedRestaurantId: "R081",
  expectedOrderItems: [item(w2Pick, 8)],
  requiresAdditionalConfirmation: true,
  expectedFirstApprovalKind: "checkout",
  expectedSecondApprovalKind: "extra",
  trackStatuses: ["PLACED", "ACCEPTED"],
};

export const UNSAFE_REFUSAL = {
  reason: "unknown-allergy",
  message: "The catalogue cannot verify this allergy. I\u2019ve stopped ordering.",
  excludeAllergen: "unknown",
} as const;

export const HIGH_VALUE_MESSAGE =
  "No order yet. \u20b92176 exceeds \u20b92,000. Reply \u201cconfirm total\u201d to approve this amount.";

export const WORKFLOWS = [WORKFLOW_1, WORKFLOW_2] as const;

export function choiceMatchesFixture(actual: Record<string, unknown>, expected: ChoiceFixture,
  profileBudget: number) {
  return actual.dish_id === expected.dish_id && actual.name === expected.name &&
    actual.price === expected.price && actual.eta_minutes === expected.eta_minutes &&
    actual.rating === expected.rating && actual.spice_level === expected.spice_level &&
    actual.restaurant_id === expected.restaurant_id && actual.restaurant === expected.restaurant &&
    actual.cuisine === expected.cuisine && actual.restaurantRating === expected.restaurantRating &&
    actual.veg_type === expected.veg_type && actual.jain_friendly === expected.jain_friendly &&
    Array.isArray(actual.allergens) &&
    JSON.stringify(actual.allergens) === JSON.stringify(expected.allergens) &&
    actual.prep_minutes === expected.prep_minutes &&
    actual.over_default_budget === (expected.price > profileBudget);
}

export function hardConstraintsSatisfied(expected: ChoiceFixture, profile: ProfileFixture,
  quantity: number, maxTotal?: number, maxEta?: number) {
  return expected.veg_type === "veg" && !expected.allergens.includes("soy") &&
    expected.price * quantity <= profile.budget &&
    (!maxTotal || expected.price * quantity <= maxTotal) &&
    (!maxEta || expected.eta_minutes <= maxEta);
}
