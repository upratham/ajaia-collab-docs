import { eq } from "drizzle-orm";
import Sharing from "./sharing";
import DocumentEditor from "./editor";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../lib/session";
import { canManage, canEdit, getAccess } from "../../../lib/access";
import { db } from "../../../db/client";
import { documents } from "../../../db/schema";

export default async function DocumentPage({ params }: PageProps<"/docs/[id]">) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const result = await db.transaction(async (tx) => {
    const role = await getAccess(user.id, id, tx);
    if (!role) return null;
    const [doc] = await tx.select().from(documents).where(eq(documents.id, id));
    return { doc, role };
  }, { behavior: "deferred" });
  if (!result) notFound();
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      {canManage(result.role) && <Sharing id={id} />}
      {canEdit(result.role) ? (
        <DocumentEditor key={id} id={id} initialTitle={result.doc.title} html={result.doc.contentHtml} />
      ) : (
        <>
          <Link href="/" className="underline">Back to documents</Link>
          <h1 className="mt-8 break-words text-3xl font-semibold">{result.doc.title}</h1>
          <p className="mt-2">Read-only access</p>
          <article className="document-body mt-6" dangerouslySetInnerHTML={{ __html: result.doc.contentHtml }} />
        </>
      )}
    </main>
  );
}
