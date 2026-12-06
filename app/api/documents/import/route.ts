import mammoth from "mammoth";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { db } from "../../../../db/client";
import { documents } from "../../../../db/schema";
import { documentFields, titleSchema } from "../../../../lib/documents";
import { currentUser } from "../../../../lib/session";

function invalid(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return invalid("Please sign in.", 401);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return invalid("Choose a file to import.");
  const extension = /\.(txt|md|docx)$/i.exec(file.name);
  if (!extension) return invalid("Choose a .txt, .md, or .docx file.");
  if (file.size > 2 * 1024 * 1024) return invalid("Choose a file of 2 MB or less.", 413);
  const title = titleSchema.safeParse(file.name.slice(0, extension.index));
  if (!title.success) return invalid("Use a file name of 1 to 200 characters before the extension.");

  const format = extension[1].toLowerCase();
  let html: string;
  if (format === "docx") {
    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) return invalid("Choose a valid Word (.docx) file.");
    try {
      const result = await mammoth.convertToHtml({ buffer }, {
        includeEmbeddedStyleMap: false, styleMap: ["u => u"],
        convertImage: mammoth.images.imgElement(async () => ({ src: "" })),
      });
      if (result.messages.some(message => message.type === "error")) return invalid("Could not read the Word document.");
      html = result.value;
    } catch {
      return invalid("Could not read the Word document. Save it as .docx and try again.");
    }
  } else {
    const text = await file.text();
    if (format === "md") {
      html = await marked.parse(text);
    } else {
      const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      html = "<p>" + escaped.replace(/\r\n|\r|\n/g, "<br>") + "</p>";
    }
  }
  const contentHtml = sanitizeHtml(html);
  if (!contentHtml.replace(/<[^>]*>/g, "").trim()) return invalid("The file contains no editable text.");

  const [doc] = await db.insert(documents).values({
    id: crypto.randomUUID(), ownerId: user.id, title: title.data, contentHtml,
  }).returning(documentFields);
  return Response.json({ ...doc, role: "owner" }, { status: 201 });
}
