import { useEffect, useRef, useState } from "react";
import type { Reply } from "../lib/agent/contracts";
import { Icon } from "./counter";

type Recognition = {
  processLocally: boolean; continuous: boolean; interimResults: boolean; lang: string;
  start(): void; stop(): void; abort(): void;
  onstart?: () => void;
  onerror?: (e: { error: string }) => void;
  onend?: () => void;
  onresult?: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
};
type Engine = {
  new(): Recognition;
  available?(options: { langs: string[]; processLocally: true; quality: "dictation" }): Promise<string>;
};

// Only derived facts. Never speak arbitrary chat, catalogue strings, references or addresses.
function summary(reply: Reply, hindi: boolean) {
  const n = reply.choices?.length;
  if (n) {
    const price = reply.choices![0].price;
    return hindi ? `${n} विकल्प हैं। पहले विकल्प की कीमत ${price} रुपये प्रति प्लेट है।` :
      `${n} meal ${n === 1 ? "option" : "options"}. The first costs ${price} rupees per serving.`;
  }
  if (reply.order) return hindi ? "ऑर्डर की स्थिति स्क्रीन पर देखें।" : "Check the order status on screen.";
  if (reply.kind === "clarification" || reply.kind === "refusal" || reply.reason)
    return hindi ? "आगे बढ़ने से पहले संदेश पढ़ें।" : "Read the message before continuing.";
  if (reply.cart) return hindi ? `कार्ट का कुल ${reply.cart.total} रुपये है।` :
    `Your cart total is ${reply.cart.total} rupees.`;
  return hindi ? "संदेश स्क्रीन पर देखें।" : "Read the reply on screen.";
}

export default function Voice({ reply, hasDraft, dictate }: {
  reply?: Reply; hasDraft: boolean; dictate: (text: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const session = useRef<Recognition | null>(null);
  const pending = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const playback = useRef<SpeechSynthesisUtterance | null>(null);
  const [lang, setLang] = useState("en-IN");
  const [phase, setPhase] = useState<"idle" | "checking" | "listening" | "stopping" | "speaking">("idle");
  const [note, setNote] = useState("");
  const idle = phase === "idle";

  function release() {
    pending.current++;
    clearTimeout(timer.current);
    const engine = session.current;
    session.current = null;
    try { engine?.abort(); } catch { /* Some engines already ended after denial. */ }
    if (playback.current) {
      playback.current = null;
      window.speechSynthesis.cancel();
    }
  }
  function cancel(message = "") {
    release();
    setPhase("idle");
    setNote(message);
  }
  useEffect(() => {
    const hide = () => { if (document.hidden) dialog.current?.close(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); release(); };
  }, []);

  async function listen() {
    if (!idle || hasDraft) return;
    const id = ++pending.current;
    const unavailable = "Local dictation unavailable for this language. Type your message instead.";
    setPhase("checking");
    setNote("Checking local language support…");
    timer.current = window.setTimeout(() => cancel(unavailable), 5000);
    try {
      const browser = window as Window & { SpeechRecognition?: Engine; webkitSpeechRecognition?: Engine };
      const API = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
      if (!window.isSecureContext || !API?.available) return cancel(unavailable);
      const status = await API.available({ langs: [lang], processLocally: true, quality: "dictation" });
      if (pending.current !== id || !dialog.current?.open) return;
      if (status !== "available") return cancel(unavailable);
      const engine = new API();
      if (!("processLocally" in engine)) return cancel(unavailable);
      engine.processLocally = true;
      if (engine.processLocally !== true) return cancel(unavailable);
      engine.lang = lang;
      engine.continuous = false;
      engine.interimResults = false;
      session.current = engine;
      engine.onstart = () => {
        if (session.current !== engine) return;
        setPhase("listening");
        setNote("Listening for one request…");
      };
      engine.onerror = e => {
        if (session.current === engine) cancel(e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone permission denied. You can still type." : "Couldn’t hear a complete request. Try typing.");
      };
      engine.onend = () => {
        if (session.current === engine) cancel("No final transcript. Try again or type.");
      };
      engine.onresult = event => {
        if (session.current !== engine || !dialog.current?.open || document.hidden) return;
        const results = Array.from(event.results);
        if (!results.length || results.some(r => !r.isFinal)) return;
        const text = results.map(r => r[0].transcript).join(" ").trim();
        if (!text || text.length > 500) return cancel("Try a shorter request or type it instead.");
        cancel();
        dialog.current.close();
        dictate(text);
      };
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => cancel("Listening timed out. Try again or type."), 15000);
      setNote("Waiting for the microphone…");
      engine.start();
    } catch (error) {
      if (pending.current === id) cancel(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Microphone permission denied. You can still type." : unavailable);
    }
  }

  function read() {
    if (!reply || !idle) return;
    const unavailable = "Local voice unavailable for this language. Read the reply on screen.";
    try {
      const voice = window.speechSynthesis?.getVoices().find(v =>
        v.localService === true && v.lang.split(/[-_]/)[0] === lang.slice(0, 2));
      if (!voice) return cancel(unavailable);
      const utterance = new SpeechSynthesisUtterance(summary(reply, lang === "hi-IN"));
      utterance.lang = voice.lang;
      utterance.voice = voice;
      playback.current = utterance;
      utterance.onend = () => { if (playback.current === utterance) cancel(); };
      utterance.onerror = () => { if (playback.current === utterance) cancel(unavailable); };
      setPhase("speaking");
      setNote("Reading summary…");
      window.speechSynthesis.speak(utterance);
    } catch { cancel(unavailable); }
  }

  return <>
    <button className="voice-open" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <Icon name="mic" />Voice
    </button>
    <dialog className="voice" ref={dialog} aria-labelledby="voice-title" onClose={() => cancel()}>
      <h2 id="voice-title">Voice</h2>
      <p>Uses local speech support only. No audio is saved. Review the words and limits before sending.</p>
      <label>Voice language
        <select value={lang} disabled={!idle} onChange={e => { setLang(e.target.value); setNote(""); }}>
          <option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी (India)</option>
        </select>
      </label>
      <p role="status">{note || (hasDraft ? "Finish or clear your draft before dictating." : "Speak once, for up to 15 seconds.")}</p>
      {idle ? <>
        <button className="primary" disabled={hasDraft} onClick={listen}><Icon name="mic" />Start listening</button>
        {reply && <button onClick={read}>Read summary</button>}
      </> : phase === "speaking" ? <button onClick={() => cancel()}>Stop playback</button> : <>
        {phase === "listening" && <button className="primary" onClick={() => {
          setPhase("stopping");
          setNote("Finishing…");
          try { session.current?.stop(); } catch { cancel("Couldn’t finish. Try typing."); }
        }}>Stop listening</button>}
        <button onClick={() => cancel("Cancelled. No draft added.")}>Cancel listening</button>
      </>}
      <button className="close" aria-label="Close voice" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
    </dialog>
  </>;
}
