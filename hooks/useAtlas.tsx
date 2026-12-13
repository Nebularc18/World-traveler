import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { selectionAsync } from "expo-haptics";
import { mergeAtlas, initialAtlas, parseAtlas, palettes, type Atlas } from "../utils/atlas";
import { readFile, updateLibrary, saveCopy } from "../storage/atlasFiles";
import { getDestinationGoal } from "../storage/preferences";
import { decryptArchive, encryptArchive, recoveryKey } from "../storage/archives";
import { useCountryStatuses } from "./useCountryStatuses";
import { useThemePreference } from "./useThemePreference";

async function readLibrary() {
  const raw = await readFile("atlas");
  return raw === null
    ? { ...initialAtlas, goal: Number(await getDestinationGoal()) || null }
    : parseAtlas(JSON.parse(raw));
}

async function readLocalCopy(name: "latest" | "previous") {
  const file = await readFile(name);
  return file ? decryptArchive(file) : null;
}

export function useArchive() {
  const { readHistory } = useCountryStatuses();
  const createArchive = useCallback(async () => {
    const latest = await readLibrary();
    return encryptArchive(await readHistory(), latest);
  }, [readHistory]);
  return { createArchive, readLocalCopy, decryptArchive, recoveryKey };
}

function useAtlasState() {
  const [book, setBook] = useState(initialAtlas);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [backup, setBackup] = useState("");
  const ref = useRef(book);
  const writes = useRef(Promise.resolve());
  const copies = useRef(Promise.resolve());
  const travel = useCountryStatuses();
  const { readHistory, loadState, statuses, regionStatuses, visitDates, homeCountry, notes, territoryParents } =
    travel;
  useEffect(() => {
    let live = true;
    (async () => {
      const value = await readLibrary();
      if (live) {
        ref.current = value;
        setBook(value);
        setState("ready");
      }
    })().catch(() => {
      if (live) setState("error");
    });
    return () => {
      live = false;
    };
  }, []);
  const persist = useCallback(
    (change: (current: Atlas) => Atlas, recovering = false) => {
      const operation = writes.current.then(async () => {
        if (state !== "ready" && !(recovering && state === "error")) throw Error("Travel library is unavailable.");
        let next: Atlas = ref.current;
        await updateLibrary((raw) => {
          let current = ref.current;
          if (raw !== null) {
            try {
              current = parseAtlas(JSON.parse(raw));
            } catch (error) {
              if (!recovering) throw error;
            }
          }
          next = parseAtlas(change(current));
          const data = JSON.stringify(next);
          if (new TextEncoder().encode(data).length > 30 * 1024 * 1024)
            throw Error("The library is full. Remove some photos.");
          return data;
        }, recovering);
        ref.current = next;
        setBook(next);
        if (recovering) setState("ready");
      });
      writes.current = operation.catch(() => undefined);
      return operation;
    },
    [state],
  );
  const save = useCallback((change: (current: Atlas) => Atlas) => persist(change), [persist]);
  const restore = useCallback(
    (incoming: Atlas) => persist((current) => mergeAtlas(current, incoming), state === "error"),
    [persist, state],
  );
  const tick = useCallback(() => {
    if (book.haptics) void selectionAsync().catch(() => undefined);
  }, [book.haptics]);
  useEffect(() => {
    if (loadState !== "ready" || state !== "ready") return;
    const timer = setTimeout(() => {
      copies.current = copies.current
        .then(async () => {
          const latest = await readLibrary();
          const history = await readHistory();
          if (
            !Object.keys(history.statuses).length &&
            !Object.keys(history.regionStatuses).length &&
            !latest.entries.length &&
            !history.homeCountry &&
            !latest.goal &&
            !Object.keys(history.notes ?? {}).length &&
            !Object.keys(history.visitDates ?? {}).length &&
            !Object.keys(history.territoryParents ?? {}).length &&
            latest.palette === "Atlas" &&
            latest.legend &&
            latest.labels &&
            latest.haptics &&
            latest.home &&
            latest.wishlist
          )
            return;
          const content = await encryptArchive(history, latest);
          await saveCopy(content);
          setBackup("Last saved " + new Date().toLocaleString());
        })
        .catch(() => setBackup("Automatic backup failed. Check device storage and try an export."));
    }, 1400);
    return () => clearTimeout(timer);
  }, [
    book,
    readHistory,
    state,
    loadState,
    statuses,
    regionStatuses,
    visitDates,
    homeCountry,
    notes,
    territoryParents,
  ]);
  return useMemo(() => ({ book, state, backup, save, restore, tick }), [book, state, backup, save, restore, tick]);
}
const Context = createContext<ReturnType<typeof useAtlasState> | null>(null);
export function AtlasProvider({ children }: { children: ReactNode }) {
  const value = useAtlasState();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAtlas() {
  const value = useContext(Context);
  if (!value) throw Error("Missing AtlasProvider");
  return value;
}
export function useMapTheme() {
  const { theme } = useThemePreference();
  const {
    book: { palette },
  } = useAtlas();
  return useMemo(() => ({ ...theme, colors: { ...theme.colors, ...palettes[palette] } }), [palette, theme]);
}
