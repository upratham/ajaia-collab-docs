import { redirect } from "next/navigation";
import { currentUser } from "../lib/session";
import Logout from "./logout";

export default async function Home() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return (
    <main className="mx-auto flex max-w-3xl items-start justify-between gap-4 px-6 py-16">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Ajaia Docs</h1>
        <p className="mt-3 text-stone-600">Signed in as {user.name} ({user.email})</p>
      </div>
      <Logout />
    </main>
  );
}
