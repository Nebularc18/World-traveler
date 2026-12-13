function access(
  name: string,
  change?: (current: string | null, store: IDBObjectStore) => string,
): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("world-traveler-atlas", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("files", change ? "readwrite" : "readonly");
      const store = tx.objectStore("files");
      const op = store.get(name);
      let result: string | null = null;
      op.onsuccess = () => {
        try {
          result = op.result ?? null;
          if (change) {
            const next = change(result, store);
            if (next !== result) store.put(next, name);
            result = next;
          }
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const readFile = (name: string) => access(name);
export const readKey = () => readFile("recovery-key");
export async function writeKey(value: string) {
  return (await access("recovery-key", (current) => current ?? value))!;
}
export async function updateLibrary(change: (raw: string | null) => string) {
  await access("atlas", change);
}
export async function saveCopy(content: string) {
  const day = JSON.parse(content).day;
  await access("latest", (previous, store) => {
    if (previous && JSON.parse(previous).day !== day) store.put(previous, "previous");
    return content;
  });
}
