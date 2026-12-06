"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { listDocuments } from "../lib/documents";

type Lists = Awaited<ReturnType<typeof listDocuments>>;

export default function Dashboard({ owned, shared }: Lists) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function change(method: "POST" | "PATCH" | "DELETE", id = "", title?: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/documents" + (id ? "/" + id : ""), {
        method, headers: { "Content-Type": "application/json" },
        body: title === undefined ? undefined : JSON.stringify({ title }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }
      if (method === "POST") router.push("/docs/" + data.id);
      router.refresh();
    } catch {
      setError("Could not update the document. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function row(doc: Lists["owned"][number] | Lists["shared"][number]) {
    const sharedDoc = "role" in doc;
    return (
      <li key={doc.id} className="flex flex-wrap items-center gap-3 border-b border-stone-200 py-3">
        <div className="min-w-0 flex-1">
          <Link className="break-words font-medium underline" href={"/docs/" + doc.id}>{doc.title}</Link>
          {sharedDoc && <p className="text-sm text-stone-600">Owner: {doc.owner_name} · {doc.role}</p>}
        </div>
        {(!sharedDoc || doc.role === "editor") && <button disabled={busy} onClick={() => {
          const title = window.prompt("Rename document", doc.title);
          if (title !== null) void change("PATCH", doc.id, title);
        }}>Rename</button>}
        {!sharedDoc && <button disabled={busy} onClick={() => {
          if (window.confirm('Delete “' + doc.title + '”?')) void change("DELETE", doc.id);
        }}>Delete</button>}
      </li>
    );
  }

  return (
    <>
      <button disabled={busy} className="my-6 rounded bg-stone-900 px-4 py-2 text-white" onClick={() => change("POST")}>New document</button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <section><h2 className="text-xl font-semibold">My documents</h2>
        {owned.length ? <ul>{owned.map(row)}</ul> : <p>You haven’t created any documents yet.</p>}
      </section>
      <section className="mt-8"><h2 className="text-xl font-semibold">Shared with me</h2>
        {shared.length ? <ul>{shared.map(row)}</ul> : <p>No documents have been shared with you yet.</p>}
      </section>
    </>
  );
}
