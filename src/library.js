import { profile, revision, uid } from "./model.js";
// Large image data URLs should never be stringified on each save.
export function same(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}

// Apply only fields touched by this tab to the latest committed library.
export function mergeCharacter(list, base, next) {
  const current = list.find((x) => x.id === next.id);
  if (!current) return { list: [next, ...list] };
  const merged = { ...current };
  let copy;
  for (const key of Object.keys(next)) {
    if (base && next[key] === base[key]) continue;
    if (
      (!base || !same(current[key], base[key])) &&
      !same(next[key], current[key]) &&
      !copy
    ) {
      const name = profile(current).name.slice(0, 18) + " · 副本";
      copy = revision(
        { ...current, id: uid() },
        { ...profile(current), name },
        "保留另一个标签页的版本",
      );
    }
    merged[key] = next[key];
  }
  const result = list.map((x) => (x.id === merged.id ? merged : x));
  if (copy) result.unshift(copy);
  return { list: result, copy };
}

// A confirmation belongs to the version the author previewed. Check in the
// same IndexedDB transaction as the write, not at dialog-open time.
export function applyPreview(list, base, next) {
  const stored = list.find((x) => x.id === next.id);
  if (base && stored) {
    const revised = base.eras !== next.eras || base.era !== next.era;
    const sensitive = ["ideas", "sources", "rooms"].filter(
      (k) => next[k] !== base[k],
    );
    if (
      (revised || sensitive.length) &&
      (stored.era !== base.era ||
        !same(stored.eras, base.eras) ||
        sensitive.some((k) => !same(stored[k], base[k])))
    )
      return { list, stale: true };
  }
  return mergeCharacter(list, base, next);
}
// Serialize read-modify-write across tabs using the existing IndexedDB store.
export function commitLibrary(db, change, draft = null) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("app", "readwrite");
    const store = tx.objectStore("app");
    const req = store.get("characters");
    let result;
    req.onsuccess = () => {
      result = change(req.result);
      if (result.list !== req.result) store.put(result.list, "characters");
      if (draft && !result.stale) store.put(draft.value, draft.key);
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error);
  });
}
