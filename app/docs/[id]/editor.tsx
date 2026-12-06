"use client";

import ExportButton from "./export-button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { createAutosave, type SaveStatus } from "./autosave";

const extensions = [
  StarterKit.configure({ underline: false, heading: { levels: [1, 2, 3] }, link: false }),
  Underline,
];

export default function DocumentEditor({ id, initialTitle, html, sharing }: {
  id: string; initialTitle: string; html: string; sharing: ReactNode;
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

  const groups = editor ? [
    [
      { label: "Bold", hint: "Bold (Ctrl+B / ⌘B)", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
      { label: "Italic", hint: "Italic (Ctrl+I / ⌘I)", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
      { label: "Underline", hint: "Underline (Ctrl+U / ⌘U)", active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    ],
    ([1, 2, 3] as const).map(level => ({
      label: "H" + level, hint: "Heading " + level, active: editor.isActive("heading", { level }),
      run: () => editor.chain().focus().toggleHeading({ level }).run(),
    })),
    [
      { label: "Bulleted list", hint: "Bulleted list", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
      { label: "Numbered list", hint: "Numbered list", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
    ],
  ] : [];

  return (
    <>
      <header className="editor-header">
        <Link href="/" className="underline" onNavigate={async event => {
          event.preventDefault();
          if (await save.flush()) { router.push("/"); router.refresh(); }
        }}>Back to documents</Link>
        <div className="editor-actions">
          <span role="status" className="editor-status" data-status={status}>{status}</span>
          {status === "Save failed" && <button onClick={() => save.flush()}>Retry save</button>}
          <ExportButton title={title} source={editor} />
          {sharing}
        </div>
      </header>
      <div className="editor-container">
        {status === "Save failed" && saveError && <p role="alert">{saveError}</p>}
        <input aria-label="Document title" className="editor-title"
          value={title} maxLength={200}
          onChange={event => { setTitle(event.target.value); save.change({ title: event.target.value }); }}
          onBlur={() => { setTitle(title.trim()); void save.flush(); }} />
        {!title.trim() && <p role="alert">Enter a document title to save.</p>}
        <div role="group" aria-label="Formatting" className="editor-toolbar">
          {groups.map(group => <div className="format-group" key={group[0].label}>
            {group.map(button => <button key={button.label} type="button" aria-pressed={button.active}
              aria-label={button.hint} title={button.hint}
              onMouseDown={event => event.preventDefault()} onClick={button.run}>{button.label}</button>)}
          </div>)}
        </div>
        <div className="editor-card">
          <EditorContent editor={editor} className="document-body" />
          <svg className="editor-bot" aria-hidden="true" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M12 7V4m-2 0h4M3 12v4m18-4v4" />
            <rect x="5.5" y="7.5" width="13" height="12" rx="4" />
            <path d="M9 12v1m6-1v1m-5 3h4" />
          </svg>
        </div>
      </div>
    </>
  );
}
