import { afterEach, expect, test, vi } from "vitest";
import { createAutosave } from "./autosave";

afterEach(() => { vi.useRealTimers(); });

test("debounces edits and sends newer changes only after an in-flight write finishes", async () => {
  vi.useFakeTimers();
  let finish!: () => void;
  const writes: object[] = [];
  const save = createAutosave(async changes => {
    writes.push(changes);
    if (writes.length === 1) await new Promise<void>(resolve => { finish = resolve; });
  }, () => {});
  save.change({ title: "Draft" });
  await vi.advanceTimersByTimeAsync(600);
  save.change({ title: "Brief" });
  await vi.advanceTimersByTimeAsync(799);
  expect(writes).toEqual([]);
  await vi.advanceTimersByTimeAsync(1);
  save.change({ content_html: "<p>New</p>" });
  const done = save.flush();
  expect(writes).toEqual([{ title: "Brief" }]);
  finish();
  expect(await done).toBe(true);
  expect(writes).toEqual([{ title: "Brief" }, { content_html: "<p>New</p>" }]);
  expect(save.hasUnsavedChanges()).toBe(false);
});

test("a failed save retains edits for retry", async () => {
  const writes: object[] = [];
  const statuses: string[] = [];
  const save = createAutosave(async changes => {
    writes.push(changes);
    if (writes.length === 1) throw new Error("Offline");
  }, status => statuses.push(status));
  save.change({ title: "Draft", content_html: "<p>Keep this</p>" });
  expect(await save.flush()).toBe(false);
  expect(statuses.at(-1)).toBe("Save failed");
  save.change({ title: "Final" });
  expect(await save.flush()).toBe(true);
  expect(writes[1]).toEqual({ title: "Final", content_html: "<p>Keep this</p>" });
  expect(statuses.at(-1)).toBe("Saved");
});
