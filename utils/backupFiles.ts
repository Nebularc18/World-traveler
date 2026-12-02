import { InvalidBackupError, MAX_BACKUP_BYTES } from "./travelBackup";

export async function exportBackupFile(content: string): Promise<void> {
  const { isAvailableAsync, shareAsync } = await import("expo-sharing");
  if (!(await isAvailableAsync())) {
    throw new Error("File sharing is unavailable.");
  }
  const { File, Paths } = await import("expo-file-system");
  const file = new File(Paths.cache, "world-traveler-backup.json");
  file.create({ overwrite: true });
  file.write(content);
  await shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json" });
}

export async function pickBackupFile(): Promise<string | null> {
  const { getDocumentAsync } = await import("expo-document-picker");
  const result = await getDocumentAsync({ copyToCacheDirectory: true });
  if (result.canceled) {
    return null;
  }
  const { File } = await import("expo-file-system");
  const asset = result.assets[0];
  const file = new File(asset.uri);
  try {
    if ((asset.size ?? file.size) > MAX_BACKUP_BYTES) {
      throw new InvalidBackupError("This file is too large to be a World Traveler backup.");
    }
    return await file.text();
  } finally {
    try {
      file.delete();
    } catch {
      // The picked copy is in the system cache and can be removed later.
    }
  }
}
