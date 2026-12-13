import { InvalidBackupError, MAX_BACKUP_BYTES } from "./travelBackup";

export async function exportBackupFile(content: string, encrypted = false): Promise<void> {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = encrypted ? "world-traveler-encrypted.json" : "world-traveler-backup.json";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickBackupFile(limit = MAX_BACKUP_BYTES): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.hidden = true;
    document.body.append(input);

    input.addEventListener("cancel", () => {
      input.remove();
      resolve(null);
    }, { once: true });
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) {
        resolve(null);
      } else if (file.size > limit) {
        reject(new InvalidBackupError("This file is too large to be a World Traveler backup."));
      } else {
        void file.text().then(resolve, reject);
      }
    }, { once: true });

    input.click();
  });
}
