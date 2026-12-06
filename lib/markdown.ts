import TurndownService from "turndown";

const converter = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
converter.addRule("underline", { filter: "u", replacement: content => "<u>" + content + "</u>" });

export function toMarkdown(html: string) {
  return converter.turndown(html) + "\n";
}
