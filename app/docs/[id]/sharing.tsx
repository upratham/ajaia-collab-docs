"use client";

import { useRef, useState, type FormEvent } from "react";
import type { SharedUser } from "../../../lib/sharing";

export default function Sharing({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [people, setPeople] = useState<SharedUser[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<SharedUser["role"]>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/api/documents/" + id + "/shares";

  async function update(url: string, options?: RequestInit) {
    setError("");
    setBusy(true);
    try {
      const response = await fetch(url, options);
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return false;
      }
      setPeople(data.shares);
      return true;
    } catch {
      setError("Could not reach the server. Reopen sharing to refresh access.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function grant(email: string, role: SharedUser["role"]) {
    return update(path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await grant(email, role)) setEmail("");
  }

  return <>
    <button className="float-right rounded bg-stone-900 px-4 py-1.5 text-white" disabled={busy} onClick={() => {
      setPeople(null);
      dialog.current?.showModal();
      void update(path);
    }}>Share</button>
    <dialog ref={dialog} aria-labelledby="share-heading"
      className="m-auto w-[min(30rem,94vw)] rounded-lg p-6 shadow-xl backdrop:bg-black/30">
      <div className="flex items-center justify-between gap-2">
        <h2 id="share-heading" className="text-xl font-semibold">Share document</h2>
        <button onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <form onSubmit={submit} className="my-5 flex flex-wrap items-end gap-2">
        <label className="grow">Email address<input type="email" required value={email}
          className="block w-full rounded border p-2" onChange={event => setEmail(event.target.value)} /></label>
        <label>Role<select className="block rounded border p-2" value={role}
          onChange={event => setRole(event.target.value as SharedUser["role"])}>
          <option value="editor">Editor</option><option value="viewer">Viewer</option>
        </select></label>
        <button disabled={busy || !people} className="rounded bg-stone-900 p-2 text-white">Grant access</button>
      </form>
      {error && <p role="alert" className="my-2 text-red-700">{error}</p>}
      <h3 className="font-semibold">People with shared access</h3>
      {people === null ? busy && <p>Loading…</p> : people.length === 0 ? <p>Only you have access.</p> :
        <ul>{people.map(person => <li key={person.userId} className="flex flex-wrap items-center gap-2 border-b py-3">
          <div className="min-w-0 grow"><p>{person.name}</p><p className="break-all text-sm">{person.email}</p></div>
          <select aria-label={"Role for " + person.email} disabled={busy} value={person.role}
            onChange={event => void grant(person.email, event.target.value as SharedUser["role"])}>
            <option value="editor">Editor</option><option value="viewer">Viewer</option>
          </select>
          <button disabled={busy} aria-label={"Remove access for " + person.email}
            onClick={() => void update(path + "/" + person.userId, { method: "DELETE" })}>Remove</button>
        </li>)}</ul>}
    </dialog>
  </>;
}
