"use client";

import { useState, useEffect, type FormEvent } from "react";
import { cities, diets, allergyTags } from "../lib/profile";
import Chat from "./chat";

type Profile = { address: string; city: string; diet: string; budget: number; allergens: string[] };
type Mode = "signup" | "login" | "profile";
const headings = { signup: "Create your account", login: "Welcome back", profile: "Your food profile" };
const actions = { signup: "Create account", login: "Log in", profile: "Save changes" };

function Preferences({ profile }: { profile: Profile | null }) {
  return <>
    <label>Address
      <input name="address" required maxLength={300} defaultValue={profile?.address}
        autoComplete="street-address" placeholder="Flat, street and locality" />
    </label>
    <div className="pair">
      <label>City
        <select name="city" defaultValue={profile?.city}>
          {Object.keys(cities).map(city => <option key={city}>{city}</option>)}
        </select>
      </label>
      <label>Diet
        <select name="diet" required defaultValue={profile?.diet ?? ""}>
          <option value="" disabled>Select diet</option>
          {diets.map((diet, i) => <option key={diet} value={diet}>
            {["Vegetarian", "Jain", "Eggetarian", "Non-vegetarian"][i]}
          </option>)}
        </select>
      </label>
    </div>
    <label>Allergens <span>(optional)</span>
      <input name="allergens" placeholder="e.g. peanut, dairy" aria-describedby="allergy-note"
        defaultValue={profile?.allergens.join(", ")} maxLength={2100} />
    </label>
    <small id="allergy-note">Separate with commas. Catalogue allergy information is incomplete.</small>
    {profile?.allergens.some(item => !allergyTags.includes(item)) &&
      <p className="warning">Some allergens have no catalogue tag. Compatibility cannot be verified.</p>}
    <label>Default budget (₹)
      <input name="budget" type="number" required inputMode="decimal" min="0.01" max="21474836.47"
        step="0.01" defaultValue={profile?.budget ?? 500} />
    </label>
  </>;
}

export default function Account({ hasCookie }: { hasCookie: boolean }) {
  const [mode, setMode] = useState<Mode>("signup");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(hasCookie);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!hasCookie) return;
    const controller = new AbortController();
    fetch("/api/profile", { signal: controller.signal }).then(async response => {
      if (response.status === 401) return setMode("login");
      if (!response.ok) throw new Error();
      setProfile(await response.json());
      setMode("profile");
    }).catch(() => {
      if (!controller.signal.aborted) setError("Unable to load your profile. Reload to retry.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [hasCookie]);

  function switchMode(next: Mode) {
    setMode(next);
    setMessage("");
    setError("");
    setProfile(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const loggingOut = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("name") === "logout";
    const action = loggingOut ? "logout" : mode;
    const credentials = { email: data.get("email"), password: data.get("password") };
    const preferences = {
      city: data.get("city"), diet: data.get("diet"), address: data.get("address"),
      budget: Number(data.get("budget")),
      allergens: String(data.get("allergens") ?? "").split(",").map(a => a.trim()).filter(Boolean),
    };
    const body = { login: credentials, signup: { ...credentials, profile: preferences },
      profile: preferences, logout: {} }[action];
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const editing = action === "profile";
      const response = await fetch(editing ? "/api/profile" : `/api/auth/${action}`, {
        method: editing ? "PUT" : "POST", body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      if (response.status === 401 && mode === "profile") {
        switchMode("login");
        return setError("Your session ended. Please log in.");
      }
      if (!response.ok) return setError((await response.json()).error);
      if (loggingOut) return switchMode("login");
      const saved = editing ? response : await fetch("/api/profile");
      if (!saved.ok) return setError("Unable to load your profile. Reload to retry.");
      setProfile(await saved.json());
      setMode("profile");
      setMessage(editing ? "Profile saved." : "You’re signed in.");
    } catch {
      setError("Connection interrupted. Check your network and reload to confirm changes.");
    } finally { setBusy(false); }
  }

  if (loading) return <div role="status">Loading your profile…</div>;
  return <>
  {mode === "profile" && profile && <Chat key={JSON.stringify(profile)} city={profile.city} diet={profile.diet} />}
  <form method="post" onSubmit={submit} aria-labelledby="heading" aria-busy={busy}>
    <h2 id="heading">{headings[mode]}</h2>
    {mode !== "profile" && <p className="switch">
      {mode === "signup" ? "Already have an account? " : "New here? "}
      <button type="button" disabled={busy} onClick={() => switchMode(mode === "signup" ? "login" : "signup")}>
        {mode === "signup" ? "Log in" : "Create account"}
      </button>
    </p>}
    <fieldset key={mode + JSON.stringify(profile)} disabled={busy}>
      {mode !== "profile" && <>
        <label>Email
          <input type="email" name="email" required maxLength={254} autoComplete="username" placeholder="you@example.com" />
        </label>
        <label>Password
          <input type="password" name="password" required minLength={12} maxLength={128}
            placeholder="At least 12 characters" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        </label>
      </>}
      {mode !== "login" && <Preferences profile={profile} />}
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <p role="status">{message}</p>
    <button className="primary" disabled={busy}>{busy ? "Please wait…" : actions[mode]} <span aria-hidden="true">→</span></button>
    {mode === "profile" && <button name="logout" className="logout" formNoValidate disabled={busy}>Log out</button>}
  </form></>;
}
