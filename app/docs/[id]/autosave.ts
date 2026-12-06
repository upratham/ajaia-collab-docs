type Changes = { title?: string; content_html?: string };
export type SaveStatus = "Saving..." | "Saved" | "Save failed";

export function createAutosave(
  write: (changes: Changes, leaving: boolean) => Promise<void>,
  show: (status: SaveStatus) => void,
) {
  let pending: Changes = {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active: Promise<boolean> | undefined;

  function flush(leaving = false): Promise<boolean> {
    clearTimeout(timer);
    if (active) return active.then(ok => ok && flush(leaving));
    if (!Object.keys(pending).length) return Promise.resolve(true);

    const changes = pending;
    pending = {};
    show("Saving...");
    active = write(changes, leaving).then(() => {
      if (!Object.keys(pending).length) show("Saved");
      return true;
    }).catch(() => {
      pending = { ...changes, ...pending };
      show("Save failed");
      return false;
    }).finally(() => { active = undefined; });
    return active;
  }

  return {
    change(changes: Changes) {
      Object.assign(pending, changes);
      show("Saving...");
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), 800);
    },
    flush,
    hasUnsavedChanges: () => Boolean(active || Object.keys(pending).length),
  };
}
