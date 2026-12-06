"use client";

import { useState } from "react";

export default function Logout() {
  const [error, setError] = useState("");
  async function signOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok || response.status === 401) {
        window.location.replace("/login");
        return;
      }
    } catch {
      // The same retry action applies to server and network failures.
    }
    setError("Could not sign out. Try again.");
  }
  return <div>
    <button className="rounded border px-3 py-1.5" onClick={signOut}>Sign out</button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
