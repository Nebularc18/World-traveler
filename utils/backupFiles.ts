import { InvalidBackupError, MAX_BACKUP_BYTES } from "./travelBackup";

export async function exportBackupFile(content: string, encrypted = false): Promise<void> {
  const { isAvailableAsync, shareAsync } = await import("expo-sharing");
  if (!(await isAvailableAsync())) {
    throw new Error("File sharing is unavailable.");
  }
  const { File, Paths } = await import("expo-file-system");
  const file = new File(Paths.cache, encrypted ? "world-traveler-encrypted.json" : "world-traveler-backup.json");
  file.create({ overwrite: true });
  file.write(content);
  await shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json" });
}

export async function pickBackupFile(limit = MAX_BACKUP_BYTES): Promise<string | null> {
  const { getDocumentAsync } = await import("expo-document-picker");
  const result = await getDocumentAsync({ type: "application/json", copyToCacheDirectory: false });
  if (result.canceled) {
    return null;
  }
  const asset = result.assets[0];
  if (asset.size !== undefined && asset.size > limit) {
    throw new InvalidBackupError("This file is too large to be a World Traveler backup.");
  }

  const { File } = await import("expo-file-system");
  const file = new File(asset.uri);
  const size = asset.size ?? file.size;
  if (!Number.isFinite(size) || size <= 0) {
    throw new InvalidBackupError("The backup is empty or its size could not be determined.");
  }
  if (size > limit) {
    throw new InvalidBackupError("This file is too large to be a World Traveler backup.");
  }
  return file.text();
}
