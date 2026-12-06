import { redirect } from "next/navigation";
import { currentUser } from "../lib/session";
import Dashboard from "./dashboard";
import { listDocuments } from "../lib/documents";
import Logout from "./logout";

export default async function Home() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const lists = await listDocuments(user.id);
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="flex items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Ajaia Docs</h1>
        <p className="mt-3 text-stone-600">Signed in as {user.name} ({user.email})</p>
      </div>
      <Logout />
      </header>
      <Dashboard {...lists} />
    </main>
  );
}
