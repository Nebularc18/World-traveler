function access(name: string, value?: string): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("world-traveler-atlas", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("files", value === undefined ? "readonly" : "readwrite");
      const store = tx.objectStore("files");
      const op = value === undefined ? store.get(name) : store.put(value, name);
      tx.oncomplete = () => {
        db.close();
        resolve(op.result ?? null);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const readFile = (name: string) => access(name);
export async function writeFile(name: string, value: string) {
  await access(name, value);
}
export const readKey = () => readFile("recovery-key");
export const writeKey = (value: string) => writeFile("recovery-key", value);
