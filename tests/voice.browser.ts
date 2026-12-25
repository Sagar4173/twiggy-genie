import assert from "node:assert/strict";
import type { Page } from "playwright-core";

type Mock = { mode: string; starts: string[]; aborts: number; spoken: string[]; late?: () => void };
declare global { interface Window { speechTest: Mock } }

export async function voiceFlow(page: Page, photo: (name: string, width: number, height: number) => Promise<void>) {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const input = page.getByLabel("Message Genie");
  await page.evaluate(() => {
    const mock: Mock = { mode: "missing", starts: [], aborts: 0, spoken: [] };
    window.speechTest = mock;
    Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined });
    Object.defineProperty(window, "SpeechRecognition", { get: () => mock.mode === "missing" ? undefined : class {
      static async available(options: { processLocally: boolean }) {
        if (!options.processLocally) throw Error();
        return mock.mode === "download" ? "downloadable" : "available";
      }
      processLocally = false;
      constructor() {
        if (mock.mode === "remote-only") Reflect.deleteProperty(this, "processLocally");
      }
      continuous = true;
      lang = "";
      onresult?: (e: unknown) => void;
      onerror?: (e: unknown) => void;
      onend?: () => void;
      onstart?: () => void;
      start() {
        mock.starts.push(`${this.lang}:${this.processLocally}:${this.continuous}`);
        if (mock.mode === "denied") this.onerror?.({ error: "not-allowed" });
        else this.onstart?.();
        mock.late = () => this.stop();
      }
      stop() {
        this.onresult?.({ results: [{ isFinal: true, 0: { transcript: "Rava Upma please" } }] });
        this.onend?.();
      }
      abort() { mock.aborts++; }
    } });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class { text: string; constructor(text: string) { this.text = text; } },
    });
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => [{ lang: "en-IN", localService: false }, { lang: "hi-IN", localService: true }],
      speak: (u: SpeechSynthesisUtterance) => { mock.spoken.push(u.text); u.onend?.(new Event("end") as SpeechSynthesisEvent); },
      cancel() {},
    } });
  });
  const mode = async (value: string) => page.evaluate(v => { window.speechTest.mode = v; }, value);
  const start = () => button("Start listening").click();
  await button("Voice").click();
  await start();
  await page.getByText(/Local dictation unavailable/).waitFor();
  for (const unavailable of ["download", "remote-only"]) {
    await mode(unavailable);
    await start();
    await page.getByText(/Local dictation unavailable/).waitFor();
  }
  assert.deepEqual(await page.evaluate(() => window.speechTest.starts), []);
  await mode("denied");
  await start();
  await page.getByText(/Microphone permission denied/).waitFor();
  await mode("ok");
  await page.getByLabel("Voice language").selectOption("hi-IN");
  await start();
  await button("Stop listening").waitFor();
  await photo("voice-listening", 375, 812);
  await button("Cancel listening").click();
  await page.evaluate(() => window.speechTest.late?.());
  assert.equal(await input.inputValue(), "");
  await start();
  await button("Stop listening").click();
  await page.getByText(/Review your transcript/).waitFor();
  assert.equal(await input.inputValue(), "Rava Upma please");
  assert.equal(await button("Add 1 D0004").count(), 0);
  await input.fill("Rava Upma");
  await input.press("Enter");
  await button("Add 1 D0004").waitFor();
  await button("Voice").click();
  await page.getByLabel("Voice language").selectOption("en-IN");
  await button("Read summary").click();
  await page.getByText(/Local voice unavailable/).waitFor();
  await page.getByLabel("Voice language").selectOption("hi-IN");
  await button("Read summary").click();
  const result = await page.evaluate(() => {
    const { starts, aborts, spoken } = window.speechTest;
    return { starts, aborts, spoken };
  });
  assert.deepEqual(result.starts, ["en-IN:true:false", "hi-IN:true:false", "hi-IN:true:false"]);
  assert.ok(result.aborts >= 1);
  assert.equal(result.spoken.length, 1);
  assert.match(result.spoken[0], /2/);
  assert.doesNotMatch(result.spoken[0], /Simulator|peanut|D0004/);
  await page.keyboard.press("Escape");
  await page.reload();
  await button("Within budget").waitFor();
  assert.equal(await input.inputValue(), "");
}
