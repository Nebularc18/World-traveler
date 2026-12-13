import { File, Paths } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

const keyName = "world-traveler.recovery.v1";
export const readKey = () => SecureStore.getItemAsync(keyName);
export async function writeKey(value: string) {
  await SecureStore.setItemAsync(keyName, value);
  return value;
}

export async function readFile(name: string) {
  const slot = await AsyncStorage.getItem("atlas-slot/" + name);
  if (!slot) return null;
  return new File(Paths.document, name + "-" + slot + ".json").text();
}

// Commit the pointer only after the inactive file has been completely written.
export async function writeFile(name: string, value: string) {
  const key = "atlas-slot/" + name;
  const slot = (await AsyncStorage.getItem(key)) === "a" ? "b" : "a";
  const file = new File(Paths.document, name + "-" + slot + ".json");
  file.create({ overwrite: true });
  file.write(value);
  await AsyncStorage.setItem(key, slot);
}

export async function updateLibrary(change: (raw: string | null) => string, recovering = false) {
  const raw = await readFile("atlas").catch((error) => {
    if (!recovering) throw error;
    return null;
  });
  await writeFile("atlas", change(raw));
}
export async function saveCopy(content: string) {
  const day = JSON.parse(content).day;
  const previous = await readFile("latest");
  if (previous && JSON.parse(previous).day !== day) await writeFile("previous", previous);
  await writeFile("latest", content);
}
