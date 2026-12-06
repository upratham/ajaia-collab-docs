import { redirect } from "next/navigation";
import { currentUser } from "../../lib/session";
import LoginForm from "./form";

export default async function Login() {
  if (await currentUser()) redirect("/");
  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <h1 className="text-3xl font-semibold">Sign in to Ajaia Docs</h1>
      <LoginForm />
      <aside className="rounded border border-stone-300 p-4 text-sm">
        <h2 className="mb-2 font-semibold">Demo accounts</h2>
        <ul><li>alice@example.com</li><li>bob@example.com</li><li>carol@example.com</li></ul>
        <p className="mt-2">Shared password: <code>team-demo-2026</code></p>
      </aside>
    </main>
  );
}
