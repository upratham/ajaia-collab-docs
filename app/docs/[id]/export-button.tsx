"use client";

import type { Editor } from "@tiptap/react";
import { toMarkdown } from "../../../lib/markdown";

export default function ExportButton({ title, source }: { title: string; source: Editor | string | null }) {
  function download() {
    if (source === null) return;
    const markdown = toMarkdown(typeof source === "string" ? source : source.getHTML());
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = (title.trim().replace(/[\\/:*?"<>|]/g, "-") || "Untitled document") + ".md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <button type="button" onClick={download} disabled={source === null}>Export Markdown</button>;
}
