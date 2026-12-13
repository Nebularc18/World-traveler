import { File, Paths } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

const keyName = "world-traveler.recovery.v1";
export const readKey = () => SecureStore.getItemAsync(keyName);
export const writeKey = (value: string) => SecureStore.setItemAsync(keyName, value);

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
