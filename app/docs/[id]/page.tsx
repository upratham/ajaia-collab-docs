import { eq } from "drizzle-orm";
import "./editor.css";
import Sharing from "./sharing";
import DocumentEditor from "./editor";
import ExportButton from "./export-button";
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
    <main className="editor-shell">
      {canEdit(result.role) ? (
        <DocumentEditor key={id} id={id} initialTitle={result.doc.title} html={result.doc.contentHtml}
          sharing={canManage(result.role) && <Sharing id={id} />} />
      ) : (
        <>
          <header className="editor-header"><Link href="/" className="underline">Back to documents</Link>
            <ExportButton title={result.doc.title} source={result.doc.contentHtml} />
          </header>
          <div className="editor-container">
            <h1 className="editor-title break-words">{result.doc.title}</h1>
            <p className="editor-status">Read-only access</p>
            <article className="document-body editor-card viewer-content" dangerouslySetInnerHTML={{ __html: result.doc.contentHtml }} />
          </div>
        </>
      )}
    </main>
  );
}
