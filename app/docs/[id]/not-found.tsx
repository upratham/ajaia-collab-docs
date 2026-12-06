import Link from "next/link";

export default function DocumentNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-4 text-2xl font-semibold">Document unavailable</h1>
      <Link href="/" className="underline">Back to documents</Link>
    </main>
  );
}
