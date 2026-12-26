// Run only against an isolated credential-free production build. No API leaves Chrome.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readdirSync } from "node:fs";
import { createServer } from "node:net";
import { chromium } from "playwright-core";
import { orderingFlow } from "./ordering.browser.ts";
import { voiceFlow } from "./voice.browser.ts";

const cwd = process.argv[2];
assert.ok(cwd && /[\\/]twiggy-build-[a-f0-9]{32}$/.test(cwd));
assert.ok(!readdirSync(cwd).some(f => f.startsWith(".env")));
assert.ok(!Object.keys(process.env).some(k => /^(GENIE_|TWIGGY_|TEST_DATABASE|DATABASE_|AUTH_SECRET|VERCEL|NEXT_PUBLIC_)/i.test(k)));
const server = createServer().listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
assert.ok(address && typeof address !== "string");
server.close();
const origin = `http://127.0.0.1:${address.port}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(address.port)],
  { cwd, env: { ...process.env, APP_URL: origin, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "inherit"] });
const exit = once(child, "exit");
try {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("start timeout")), 30000);
    child.stdout.on("data", chunk => {
      if (/ready in|ready on/i.test(String(chunk))) { clearTimeout(timer); resolve(); }
    });
    child.once("exit", () => { clearTimeout(timer); reject(Error("server closed")); });
  });
  // Check the built server before installing any browser mocks. No credentials
  // are supplied, so the real transport guards must stop before database access.
  for (const path of ["/", "/api/chat", "/mcp"]) {
    const response = await fetch(origin + path, { method: path === "/" ? "GET" : "POST",
      headers: { Origin: origin, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: path === "/" ? undefined : "{}", redirect: "error" });
    assert.equal(response.status, path === "/" ? 200 : 401, path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(response.headers.get("x-frame-options"), path === "/" ? "DENY" : null, path);
    assert.equal(response.headers.get("content-security-policy"), null, path);
    if (path === "/mcp") assert.match(response.headers.get("www-authenticate") ?? "", /^Bearer/);
    if (path !== "/") {
      await response.body?.cancel();
      continue;
    }
    const html = await response.text();
    for (const [extension, mime] of [["css", /^text\/css\b/i], ["js", /^(?:text|application)\/javascript\b/i]] as const) {
      const asset = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)]
        .map(match => match[1]).find(url => url.split("?")[0].endsWith(`.${extension}`));
      assert.ok(asset, extension);
      const file = await fetch(origin + asset, { redirect: "error" });
      assert.equal(file.status, 200);
      assert.match(file.headers.get("content-type") ?? "", mime);
      assert.equal(file.headers.get("x-content-type-options"), "nosniff");
      await file.body?.cancel();
    }
  }
  console.log("PASS: production build headers on HTML, CSS, JS and anonymous chat/MCP POSTs");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(4500);
    page.setDefaultNavigationTimeout(20000);
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.name));
    const profile = { city: "Bengaluru", diet: "veg", address: "Simulator lane", allergens: ["peanut"], budget: 500 };
    const empty = { version: 0, restaurant_id: null, items: [], total: 0, constraints: {}, eta_minutes: 0,
      blocked_reason: null, over_default_budget: false, requires_additional_confirmation: false };
    const menu = { name: "Rava Upma", restaurant_id: "R001", restaurant: "Demo Kitchen", restaurantRating: 4.7,
      cuisine: "South Indian", veg_type: "veg", jain_friendly: true, spice_level: 1, allergens: ["gluten", "tree_nut"] };
    const choices = [{ ...menu, dish_id: "D0003", price: 343, rating: 4.6, eta_minutes: 35 },
      { ...menu, dish_id: "D0004", price: 286, rating: 3.8, eta_minutes: 43 }];
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/api/profile") {
        if (route.request().method() === "PUT") Object.assign(profile, route.request().postDataJSON());
        return route.fulfill({ json: profile });
      }
      if (url.pathname === "/api/commerce/cart") return route.fulfill({ json: empty });
      if (url.pathname === "/api/chat" && route.request().method() === "GET")
        return route.fulfill({ json: { revision: null, inference: false } });
      if (url.pathname === "/api/chat" && route.request().method() === "POST") {
        const { text } = route.request().postDataJSON();
        if (text !== "Rava Upma" && text !== "add 1 D0004") errors.push("unexpected command");
        const reply = text === "Rava Upma" ? { cart: empty, message: "Choose a dish to add.", quantity: 1, choices } :
          { message: "Cart updated.", cart: { ...empty, total: 286, restaurant_id: "R001", eta_minutes: 43,
            items: [{ name: menu.name, dish_id: "D0004", price: 286, quantity: 1, subtotal: 286 }] } };
        return route.fulfill({ contentType: "application/x-ndjson",
          body: JSON.stringify({ source: "local", reply, revision: crypto.randomUUID(), trace: [], limits: {} }) + "\n" });
      }
      if (url.pathname.startsWith("/api/") || url.pathname === "/mcp") {
        errors.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    const photo = async (name: string, width: number, height: number) => {
      await page.setViewportSize({ width, height });
      const target = name === "compare-phone" ? ".comparison" : name === "recommendations-phone" ? ".menu-list" :
        ["checkout-phone", "additional-phone", "cancel-phone"].includes(name) ? ".review" : "";
      if (target) {
        await page.locator(target).evaluate(el => el.scrollIntoView({ block: "center" }));
        if (target === ".review") assert.ok(await page.evaluate(() =>
          document.querySelector(".consent")!.getBoundingClientRect().bottom <=
          document.querySelector(".cart-dock")!.getBoundingClientRect().top), `${name} consent obscured`);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
      await page.screenshot({ path: `test-results/phase6h-shell/${name}.png`, fullPage: width > 900 || name === "login" });
    };
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    await page.goto(origin);
    await button("Create account").waitFor();
    await photo("signup", 1280, 860);
    await button("Log in").click();
    await photo("login", 375, 812);
    await page.context().addCookies([{ name: "twiggy_session", value: "mock", url: origin }]);
    await page.reload();
    await button("Preferences").waitFor();
    await button("Open cart").getByText("Your cart is empty").waitFor();
    await page.getByText("Your order", { exact: true }).first().waitFor({ state: "attached" });
    assert.equal(await button("Save changes").count(), 0);
    await photo("phone", 375, 812);
    await button("Open cart").waitFor();
    assert.ok(await page.evaluate(() => new Set([...document.querySelectorAll(".starters button")]
      .map(b => b.getBoundingClientRect().top)).size === 1));
    await photo("narrow", 320, 568);
    await photo("tablet", 768, 1024);
    await photo("compact", 920, 768);
    assert.ok(await page.evaluate(() => {
      const buttons = [...document.querySelectorAll(".starters button")];
      const title = document.querySelector("h1")!;
      return buttons.length === 3 && buttons.every(b => b.getBoundingClientRect().top === buttons[0].getBoundingClientRect().top) &&
        title.clientHeight < 2.5 * parseFloat(getComputedStyle(title).lineHeight);
    }), "compact heading should fit two lines with all starter buttons in one row");
    await photo("desktop", 1440, 900);
    assert.equal(await page.getByText("Bengaluru", { exact: true }).evaluateAll(elements =>
      elements.filter(el => el.getClientRects().length).length), 1);
    await button("Preferences").focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog", { name: "Your food profile" }).waitFor();
    assert.equal(await page.getByLabel("Allergens").inputValue(), "peanut");
    assert.equal(await page.getByLabel("Default budget").inputValue(), "500");
    await photo("profile", 390, 844);
    await page.getByLabel("Allergens").fill("peanut, sesame");
    await page.keyboard.press("Escape");
    assert.ok(await button("Preferences").evaluate(element => document.activeElement === element));
    await button("Preferences").click();
    assert.equal(await page.getByLabel("Allergens").inputValue(), "peanut");
    await button("Clear allergens").click();
    await page.getByLabel("Default budget").fill("650");
    await button("Save changes").click();
    await page.getByText("Profile saved.").waitFor();
    await page.reload();
    await button("Preferences").click();
    assert.equal(await page.getByLabel("Allergens").inputValue(), "");
    assert.equal(await page.getByLabel("Default budget").inputValue(), "650");
    await page.getByLabel("Allergens").fill("peanut");
    await page.getByLabel("Default budget").fill("500");
    await button("Save changes").click();
    await page.getByText("Profile saved.").waitFor();
    await voiceFlow(page, photo);
    await button("Within budget").click();
    const input = page.getByLabel("Message Genie");
    assert.equal(await input.inputValue(), "Food under ₹500");
    await input.fill("Rava Upma");
    await input.press("Enter");
    await button("Help me choose").click();
    assert.equal(await input.inputValue(), "Help me choose: ");
    assert.ok(await button("Add 1 D0004").isDisabled());
    await input.fill("");
    await photo("choices", 390, 844);
    await button("Add 1 D0004").click();
    await page.getByText("Cart updated.").waitFor();
    await button("Open cart").click();
    await page.getByRole("dialog").getByText(/D0004/).waitFor();
    assert.ok(await button("Preview order").isEnabled());
    await page.keyboard.press("Escape");
    await photo("cart", 1280, 860);
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    await orderingFlow(page, photo);
    assert.deepEqual(errors, []);
    console.log("PASS: mocked Chrome ordering, preferences, voice controls, keyboard and responsive captures");
  } finally { await browser.close(); }
} finally { child.kill(); await exit; }
