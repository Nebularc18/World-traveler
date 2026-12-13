import { toByteArray } from "base64-js";
import { AESEncryptionKey, AESSealedData, aesEncryptAsync, aesDecryptAsync } from "expo-crypto";
import { readKey, writeKey } from "./atlasFiles";
import type { TravelHistory } from "./countryStatusData";
import { parseTravelBackupHistory, serializeTravelBackup } from "../utils/travelBackup";
import { parseAtlas, archiveLimit, type Atlas } from "../utils/atlas";

let pending: Promise<string> | undefined;
export function recoveryKey() {
  if (!pending)
    pending = (async () => {
      const stored = await readKey();
      if (stored) return stored;
      const value = await (await AESEncryptionKey.generate()).encoded("hex");
      return writeKey(value);
    })().catch((error) => {
      pending = undefined;
      throw error;
    });
  return pending;
}
export async function encryptArchive(history: TravelHistory, atlas: Atlas) {
  const key = await AESEncryptionKey.import(await recoveryKey(), "hex");
  const created = new Date().toISOString();
  const payload = new TextEncoder().encode(
    JSON.stringify({
      history: JSON.parse(serializeTravelBackup({ ...history, homeCountry: history.homeCountry ?? undefined })),
      atlas,
      created,
    }),
  );
  const sealed = await aesEncryptAsync(payload, key);
  const text = JSON.stringify({
    format: "world-traveler-aes-v1",
    day: created.slice(0, 10),
    data: await sealed.combined("base64"),
  });
  if (text.length > archiveLimit) throw Error("Archive too large");
  return text;
}
export async function decryptArchive(content: string, secret?: string) {
  const envelope = JSON.parse(content);
  if (
    envelope.format !== "world-traveler-aes-v1" ||
    typeof envelope.data !== "string" ||
    content.length > archiveLimit ||
    envelope.data.length < 40
  )
    throw Error("Invalid archive");
  const hex = secret?.replace(/\s/g, "") || (await recoveryKey());
  if (!/^[a-f0-9]{64}$/i.test(hex)) throw Error("Invalid key");
  const key = await AESEncryptionKey.import(hex, "hex");
  const bytes = await aesDecryptAsync(AESSealedData.fromCombined(toByteArray(envelope.data)), key);
  const decoded = JSON.parse(new TextDecoder().decode(bytes));
  if (!Number.isFinite(Date.parse(decoded.created))) throw Error("Missing date");
  return {
    history: parseTravelBackupHistory(JSON.stringify(decoded.history)),
    atlas: parseAtlas(decoded.atlas),
    created: String(decoded.created),
  };
}
