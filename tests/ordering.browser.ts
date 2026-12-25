import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import { runChatTurn } from "../lib/agent/controller.ts";
import { memory, turn, type Cart, type Tools, type Receipt, type Choice } from "../lib/agent/contracts.ts";
import { project, recordActivity } from "../lib/agent/workspace.ts";

// Real controller and turn schema, scripted commerce and authentication. Never connects to a database.
export async function orderingFlow(page: Page, photo: (name: string, width: number, height: number) => Promise<void>) {
  const profile = { city: "Bengaluru", diet: "veg", allergens: ["peanut"], budget: 500 };
  await page.route("**/api/profile", route => route.fulfill({ json: { ...profile, address: "Simulator lane, Bengaluru" } }));
  const empty: Cart = { version: 0, total: 0, restaurant_id: null, items: [], constraints: {}, eta_minutes: 0,
    over_default_budget: false, requires_additional_confirmation: false, blocked_reason: null };
  const dish = { name: "Rava Upma", veg_type: "veg", jain_friendly: true, spice_level: 1, allergens: ["gluten"],
    prep_minutes: 12, over_default_budget: false, restaurant: "Demo Kitchen", restaurant_id: "R001",
    restaurantRating: 4.7, cuisine: "South Indian" } as const;
  const dishes: Choice[] = [
    { ...dish, allergens: ["gluten"], dish_id: "D0003", price: 343, rating: 4.6, eta_minutes: 35 },
    { ...dish, allergens: ["gluten", "tree_nut"], dish_id: "D0004", price: 286, rating: 3.8, eta_minutes: 43 },
  ];
  let cart = empty, state = memory.parse({}), revision: string | null = null;
  let order: Receipt | undefined;
  let stale = false, interrupt = false, expire = false;
  let pause: Promise<void> | undefined;
  const posts: string[] = [], writes: string[] = [], violations: string[] = [];
  const optIns: string[] = [];
  const tools = {
    orderId: async () => order?.order_id, address: async () => "Simulator lane, Bengaluru",
    async call(name: string, args: Record<string, unknown>) {
      state.trace.push({ tool: name as keyof typeof import("../lib/mcp/outputs.ts").outputs, ok: true, ms: 12 });
      if (name === "view_cart") return cart;
      if (name === "search_restaurants") return { restaurants: [{ ...dish, name: dish.restaurant, rating: 4.7, dishes }] };
      if (name === "track_order") return order;
      writes.push(name);
      if (name === "add_to_cart") {
        const d = dishes.find(d => d.dish_id === args.dish_id)!;
        const quantity = Number(args.quantity);
        if (args.operation === "remove") return cart = { ...empty, version: cart.version + 1 };
        const total = d.price * quantity;
        return cart = { ...cart, version: cart.version + 1, restaurant_id: d.restaurant_id, total,
          eta_minutes: d.eta_minutes, requires_additional_confirmation: total > profile.budget || total > 2000,
          over_default_budget: total > profile.budget,
          items: [{ dish_id: d.dish_id, name: d.name, price: d.price, subtotal: total, quantity }] };
      }
      if (name === "preview_order") return { ...cart, confirmation_id: crypto.randomUUID(),
        status: "CONFIRMATION_REQUIRED", expires_at: new Date(Date.now() + (expire ? 1500 : 300000)).toISOString() };
      if (name === "place_order") {
        if (cart.requires_additional_confirmation && !args.additional) return { total: cart.total,
          status: "ADDITIONAL_CONFIRMATION_REQUIRED", additional_confirmation_id: crypto.randomUUID() };
        const at = new Date().toISOString();
        order = { order_id: crypto.randomUUID(), restaurant_id: cart.restaurant_id!, total: cart.total, items: cart.items,
          can_cancel: true, eta_minutes: cart.eta_minutes, status: "ACCEPTED",
          timeline: [{ status: "PLACED", at: new Date(Date.now() - 15000).toISOString() }, { status: "ACCEPTED", at }] };
        cart = { ...empty, version: cart.version + 1 };
        return order;
      }
      if (name === "cancel_order" && order) return order = { ...order, can_cancel: false, status: "CANCELLED",
        eta_minutes: null, timeline: [...order.timeline, { status: "CANCELLED", at: new Date().toISOString() }] };
      throw Error("Unscripted operation");
    },
  } as unknown as Tools;
  await page.route("**/api/commerce/cart", route => route.fulfill({ json: cart }));
  await page.route("**/api/chat", async route => {
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ json: { revision, inference: true, workspace: project(state) } });
    const input = turn.parse(request.postDataJSON());
    posts.push(input.text);
    if (stale || input.revision !== revision) {
      stale = false;
      revision = crypto.randomUUID();
      return route.fulfill({ status: 409 });
    }
    if (input.cartVersion !== cart.version && input.text !== "review status") violations.push("cart version");
    if (pause) await pause;
    state.trace = [];
    if (input.aiConsent) optIns.push(input.text);
    const reply = await runChatTurn(input, state, profile, tools, undefined,
      input.aiConsent ? async () => { throw Error("mock outage"); } : undefined);
    revision = crypto.randomUUID();
    const source = reply.comparison === "fallback" ? "unavailable" : "local";
    recordActivity(state, reply, source);
    state = memory.parse(JSON.parse(JSON.stringify(state)));
    if (interrupt) { interrupt = false; return route.abort(); }
    return route.fulfill({ contentType: "application/x-ndjson", body: JSON.stringify({
      source, reply, revision, trace: state.trace, limits: state.preferences, workspace: project(state),
    }) + "\n" });
  });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const ask = async (text: string) => {
    const input = page.getByLabel("Message Genie");
    await input.fill(text);
    await input.press("Enter");
  };
  await page.reload();
  await ask("Mujhey Rava Upma chahiye, soya mat daalna");
  await click("Compare dishes");
  await page.getByText("₹57 less", { exact: false }).first().waitFor();
  await page.getByText(/Local assistance · 2 tool calls/).click();
  await page.getByText(/Find matching dishes · OK/).waitFor();
  await photo("compare", 1280, 900);
  await photo("compare-phone", 375, 812);
  await page.reload();
  await page.getByText(/avoid soy/i).first().waitFor();
  assert.equal(await button("Add 1 D0004").count(), 0);
  await click("Refresh options");
  await button("Add 1 D0004").waitFor();
  const preference = "Help me choose: What good are the savings when the wait is that long?";
  await ask(preference);
  await page.getByText(/Which matters more:/).first().waitFor();
  assert.deepEqual(optIns, []);
  await page.getByLabel("Message Genie").fill(preference);
  const optIn = button("Compare once with Groq AI");
  await optIn.focus();
  await photo("ai-consent", 1280, 900);
  await page.setViewportSize({ width: 375, height: 812 });
  await optIn.evaluate(el => el.scrollIntoView({ block: "center" }));
  await photo("ai-consent-phone", 375, 812);
  await page.keyboard.press("Enter");
  await page.getByText(/AI unavailable\. Using/).waitFor();
  await ask("price");
  await page.getByText(/I put a lower total/).first().waitFor();
  await click("Increase D0004");
  await button("Add 2 D0004").waitFor();
  assert.match(await button("Add 2 D0004").innerText(), /₹572/);
  await photo("recommendations", 1360, 920);
  await photo("recommendations-phone", 375, 812);
  let release!: () => void;
  pause = new Promise<void>(resolve => { release = resolve; });
  await button("Add 2 D0004").evaluate(el => { (el as HTMLElement).click(); (el as HTMLElement).click(); });
  assert.ok(await button("Add 2 D0004").isDisabled());
  assert.ok(await button("Add 1 D0003").isDisabled());
  release();
  pause = undefined;
  await page.getByText(/Cart updated/).first().waitFor();
  assert.equal(posts.filter(p => p === "add 2 D0004").length, 1);
  assert.equal(cart.total, 572);
  await page.reload();
  await page.getByRole("button", { name: "Open cart" }).getByText(/572/).waitFor();
  await photo("mobile-cart", 375, 812);
  await click("Open cart");
  await photo("sheet", 375, 812);
  await click("Increase cart D0004");
  await button("Open cart").getByText(/858/).waitFor();
  await click("Open cart");
  await click("Decrease cart D0004");
  await button("Open cart").getByText(/572/).waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await ask("Rava Upma");
  await button("Add 1 D0003").waitFor();
  await page.getByRole("complementary").getByText("₹572", { exact: true }).first().waitFor();
  await photo("cart-and-results", 1280, 900);
  await click("Compare dishes");
  await page.getByText(/Same ETA/).waitFor();
  await click("Preview order");
  await button("Continue to amount approval").waitFor();
  assert.equal(await button("Voice").count(), 0);
  await page.getByText(/Simulator lane/).first().waitFor();
  await photo("checkout", 1280, 900);
  await photo("checkout-phone", 375, 812);
  await click("Decline");
  await page.getByText(/Stopped\./).first().waitFor();
  assert.equal(writes.includes("place_order"), false);
  await click("Open cart");
  await click("Preview order");
  await click("Continue to amount approval");
  await button("Approve ₹572").waitFor();
  assert.equal(await button("Voice").count(), 0);
  assert.equal(order, undefined);
  await photo("additional-phone", 375, 812);
  await photo("additional", 1280, 900);
  await page.reload();
  await page.getByText(/fresh preview/i).first().waitFor();
  assert.equal(await button("Approve ₹572").count(), 0);
  expire = true;
  await click("Preview order");
  await button("Continue to amount approval").waitFor();
  await page.getByText(/Preview expired/).first().waitFor();
  assert.equal(await button("Continue to amount approval").count(), 0);
  expire = false;
  await click("Refresh preview");
  await button("Continue to amount approval").waitFor();
  stale = true;
  await click("Continue to amount approval");
  await page.getByRole("alert").getByText(/changed/i).first().waitFor();
  await click("Check cart and order");
  await button("Preview order").waitFor();
  assert.equal(writes.filter(n => n === "place_order").length, 1);
  await click("Preview order");
  await click("Continue to amount approval");
  interrupt = true;
  await click("Approve ₹572");
  await button("Check cart and order").waitFor();
  await photo("interrupted", 1280, 900);
  await click("Check cart and order");
  await button("Cancel order").waitFor();
  assert.equal(posts.filter(p => p === "confirm total").length, 1);
  assert.equal(cart.total, 0);
  await photo("tracking", 1280, 900);
  await click("Cancel order");
  await button("Confirm cancellation").waitFor();
  assert.equal(await button("Voice").count(), 0);
  assert.equal(writes.includes("cancel_order"), false);
  await photo("cancel-phone", 390, 844);
  await click("Confirm cancellation");
  await page.getByText("Your order was cancelled.", { exact: true }).waitFor();
  assert.equal(writes.filter(n => n === "cancel_order").length, 1);
  await page.setViewportSize({ width: 1280, height: 900 });
  await ask("add 1 D0004");
  await click("Preview order");
  await click("Place order · ₹286");
  await page.getByText(/Order placed\. Your cart is now empty/).first().waitFor();
  await page.getByRole("complementary").getByText("Your cart is empty").waitFor();
  assert.equal(writes.filter(n => n === "place_order").length, 4);
  const delivered = order as Receipt | undefined;
  assert.ok(delivered);
  order = { ...delivered, status: "DELIVERED", can_cancel: false, eta_minutes: 0,
    timeline: [...delivered.timeline, { status: "DELIVERED", at: new Date().toISOString() }] };
  const beforeLookup = writes.length;
  await click("Track order");
  await click("Check D0004 again");
  await button("Add 1 D0004").waitFor();
  assert.equal(writes.length, beforeLookup);
  profile.budget = 3000;
  await page.reload();
  await ask("add 7 D0003");
  await click("Preview order");
  await click("Continue to amount approval");
  await button("Approve ₹2401").waitFor();
  await page.getByText("High-value order · above ₹2,000").waitFor();
  assert.equal(await page.getByText(/above your .* saved budget/).count(), 0);
  await photo("high-value", 1280, 900);
  await click("Decline");
  await button("Remove D0003").waitFor();
  await click("Remove D0003");
  await page.getByRole("complementary").getByText("Your cart is empty").waitFor();
  assert.equal(writes.filter(n => n === "place_order").length, 5);
  await ask("Rava Upma under 300");
  await click("Increase D0004");
  assert.ok(await button("Add 2 D0004").isDisabled());
  await page.getByText(/Over your ₹300 limit/).waitFor();
  assert.deepEqual(optIns, [preference]);
  assert.deepEqual(violations, []);
}
