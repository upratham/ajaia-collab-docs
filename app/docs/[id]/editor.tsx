"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { createAutosave, type SaveStatus } from "./autosave";

const extensions = [
  StarterKit.configure({ underline: false, heading: { levels: [1, 2, 3] }, link: false }),
  Underline,
];

export default function DocumentEditor({ id, initialTitle, html }: {
  id: string; initialTitle: string; html: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<SaveStatus>("Saved");
  const [saveError, setSaveError] = useState("");
  const [save] = useState(() => createAutosave(async (changes, leaving) => {
    setSaveError("");
    const response = await fetch("/api/documents/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
      keepalive: leaving,
    });
    if (!response.ok) {
      const error = await response.json();
      setSaveError(error.error);
      throw new Error(error.error);
    }
  }, setStatus));

  const editor = useEditor({
    extensions, content: html, immediatelyRender: false, shouldRerenderOnTransaction: true,
    editorProps: { attributes: { "aria-label": "Document content", role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => save.change({ content_html: editor.getHTML() }),
    onBlur: () => { void save.flush(); },
  });

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!save.hasUnsavedChanges()) return;
      void save.flush(true);
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      void save.flush(true);
    };
  }, [save]);

  const buttons = editor ? [
    { label: "Bold", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Underline", active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    ...([1, 2, 3] as const).map(level => ({
      label: "H" + level, active: editor.isActive("heading", { level }),
      run: () => editor.chain().focus().toggleHeading({ level }).run(),
    })),
    { label: "Bulleted list", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
  ] : [];

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="underline" onNavigate={async event => {
          event.preventDefault();
          if (await save.flush()) { router.push("/"); router.refresh(); }
        }}>Back to documents</Link>
        <span role="status">{status}</span>
        {status === "Save failed" && <button onClick={() => save.flush()}>Retry save</button>}
      </div>
      {status === "Save failed" && saveError && <p role="alert">{saveError}</p>}
      <input aria-label="Document title" className="my-6 w-full rounded border border-stone-300 bg-white px-3 py-2 text-3xl font-semibold"
        value={title} maxLength={200}
        onChange={event => { setTitle(event.target.value); save.change({ title: event.target.value }); }}
        onBlur={() => { setTitle(title.trim()); void save.flush(); }} />
      {!title.trim() && <p role="alert">Enter a document title to save.</p>}
      <div role="group" aria-label="Formatting" className="flex flex-wrap gap-1 border-y py-2">
        {buttons.map(button => <button key={button.label} type="button" aria-pressed={button.active}
          className="rounded px-2 py-1 hover:bg-stone-200 aria-pressed:bg-stone-800 aria-pressed:text-white"
          onMouseDown={event => event.preventDefault()} onClick={button.run}>{button.label}</button>)}
      </div>
      <EditorContent editor={editor} className="document-body mt-4 rounded border border-stone-300 bg-white" />
    </>
  );
}
