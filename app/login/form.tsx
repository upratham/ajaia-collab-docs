"use client";

import { useState, type FormEvent } from "react";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (response.ok) {
        window.location.replace("/");
        return;
      }
      setError((await response.json()).error);
    } catch {
      setError("Could not sign in. Try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={signIn} className="my-6 grid gap-4">
      <label>Email<input className="mt-1 w-full rounded border p-2" name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input className="mt-1 w-full rounded border p-2" name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button disabled={busy} className="rounded bg-stone-900 p-2 text-white disabled:opacity-60">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
