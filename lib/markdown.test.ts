import { expect, it } from "vitest";
import { toMarkdown } from "./markdown";

it("exports rich text, nested lists, and literal Markdown punctuation", () => {
  const result = toMarkdown("<h2>Plan</h2><p><strong>Bold</strong> <em>italic</em> <u>under</u> *literal*</p><ol><li>First<ul><li>Nested</li></ul></li></ol>");
  expect(result).toContain("## Plan");
  expect(result).toContain("**Bold** _italic_ <u>under</u> \\*literal\\*");
  expect(result).toMatch(/1\.\s+First\n\s+-\s+Nested/);
});
