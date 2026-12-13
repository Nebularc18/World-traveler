import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getDocumentAsync } from "expo-document-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { randomUUID } from "expo-crypto";
import { Action, Field, Heading, Hint, kit, Panel, useColors } from "../components/AtlasKit";
import { DestinationSheet } from "../components/DestinationSheet";
import { countries, countriesByCode } from "../data/countries";
import { useAtlas } from "../hooks/useAtlas";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { entryError, localDay, photoLimit, type Entry } from "../utils/atlas";
import { getCountryFlag, getCountryStatusLabel } from "../utils/countryHelpers";
import { normalizeCountrySearch, rankCountrySearch } from "../utils/countrySearch";

export default function EntryScreen() {
  const params = useLocalSearchParams<{ id?: string; kind?: string; code?: string }>();
  const { book, state } = useAtlas();
  const router = useRouter();
  const c = useColors();
  const found = book.entries.find((e) => e.id === params.id);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      {state === "ready" && (!params.id || found) ? (
        <Editor
          initial={found}
          kind={params.kind === "plan" || params.kind === "list" ? params.kind : "journal"}
          code={params.code}
        />
      ) : (
        <View style={kit.content}>
          <Action label="Back" onPress={() => router.back()} />
          <Hint>{state === "loading" ? "Opening…" : "Entry unavailable."}</Hint>
        </View>
      )}
    </SafeAreaView>
  );
}

function Editor({ initial, kind, code }: { initial?: Entry; kind: Entry["kind"]; code?: string }) {
  const { save, tick } = useAtlas();
  const c = useColors();
  const router = useRouter();
  const { statuses, changeVisitDate } = useCountryStatuses();
  const [entry, set] = useState<Entry>(
    () =>
      initial ?? {
        id: randomUUID(),
        title: "",
        kind,
        codes: code && Object.hasOwn(countriesByCode, code) ? [code] : [],
        start: kind === "journal" ? localDay() : "",
        end: "",
        note: "",
        tasks: [],
        photos: [],
      },
  );
  const [query, search] = useState("");
  const [picker, pick] = useState(!entry.codes.length);
  const [task, setTask] = useState("");
  const [error, report] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, confirm] = useState(false);
  const [selected, select] = useState<string | null>(null);
  const [photo, view] = useState<string | null>(null);
  const [log, setLog] = useState(false);
  const list = entry.kind === "list",
    plan = entry.kind === "plan";
  function update(change: Partial<Entry>) {
    set((old) => ({ ...old, ...change }));
    report("");
  }
  async function commit(deleting = false) {
    const value = {
      ...entry,
      title: entry.title.trim(),
      tasks: task.trim() ? [...entry.tasks, { title: task.trim(), done: false }] : entry.tasks,
    };
    if (!deleting && entryError(value)) {
      report(entryError(value));
      return;
    }
    setBusy(true);
    try {
      await save((current) => ({
        ...current,
        entries: [...(deleting ? [] : [value]), ...current.entries.filter((e) => e.id !== entry.id)],
      }));
      if (!deleting && log && value.kind === "journal") {
        for (const country of value.codes) await changeVisitDate(country, value.start);
      }
      tick();
      router.back();
    } catch {
      report("Couldn’t finish saving. Check storage and retry. Large photo libraries may need fewer pictures.");
    } finally {
      setBusy(false);
    }
  }
  async function addPhoto() {
    setBusy(true);
    try {
      const file = await getDocumentAsync({ type: "image/*", copyToCacheDirectory: true });
      if (file.canceled) return;
      const context = ImageManipulator.manipulate(file.assets[0].uri);
      const raw = await context.renderAsync();
      const scale = Math.min(1, 1280 / Math.max(raw.width, raw.height));
      const image = await context.resize({ width: Math.max(1, Math.round(raw.width * scale)) }).renderAsync();
      const result = await image.saveAsync({ compress: 0.72, format: SaveFormat.JPEG, base64: true });
      const uri = "data:image/jpeg;base64," + result.base64;
      if (!result.base64 || uri.length > photoLimit) throw Error();
      update({ photos: [...entry.photos, uri] });
    } catch {
      report("Couldn’t add this photo. Try a smaller image.");
    } finally {
      setBusy(false);
    }
  }
  const matches = countries
    .map((country) => ({ country, rank: rankCountrySearch(country, normalizeCountrySearch(query)) }))
    .filter((m) => m.rank >= 0 && !entry.codes.includes(m.country.code))
    .sort((a, b) => a.rank - b.rank);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[kit.row, { paddingHorizontal: 16, paddingVertical: 8, justifyContent: "space-between" }]}>
        <Action label="Cancel" disabled={busy} onPress={() => router.back()} />
        <Heading>{list ? "Collection" : plan ? "Trip plan" : "Journal"}</Heading>
        <Action primary label={busy ? "Working…" : "Save"} disabled={busy} onPress={() => void commit()} />
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={{ padding: 12, color: c.accent }}>
          {error}
        </Text>
      )}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={kit.content}>
        <Field
          value={entry.title}
          maxLength={90}
          placeholder={list ? "Collection name" : "Trip title"}
          onChangeText={(title) => update({ title })}
        />
        {!list && (
          <Panel>
            <Heading>Dates</Heading>
            <Field
              value={entry.start}
              placeholder="Start · YYYY-MM-DD"
              maxLength={10}
              onChangeText={(start) => update({ start })}
            />
            <Field
              value={entry.end}
              placeholder="End · YYYY-MM-DD (optional)"
              maxLength={10}
              onChangeText={(end) => update({ end })}
            />
            {plan ? (
              <Action
                icon="book-open-page-variant"
                label="Turn into a journal entry"
                onPress={() => update({ kind: "journal" })}
              />
            ) : (
              <>
                <Action
                  icon={log ? "checkbox-marked" : "checkbox-blank-outline"}
                  label="Log destinations on map"
                  selected={log}
                  onPress={() => setLog(!log)}
                />
                <Hint>
                  {log
                    ? "Adds the start date to every selected place. Existing visit dates stay on your map."
                    : "Journal edits leave your map and visit dates unchanged."}
                </Hint>
              </>
            )}
          </Panel>
        )}
        <Panel>
          <Heading>Destinations · {entry.codes.length}</Heading>
          {entry.codes.map((code) => (
            <View key={code} style={[kit.row, { flexWrap: "nowrap" }]}>
              <Pressable accessibilityRole="button" style={{ flex: 1 }} onPress={() => select(code)}>
                <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>
                  {getCountryFlag(code)} {countriesByCode[code].name}
                </Text>
                <Hint>{getCountryStatusLabel(statuses[code] ?? "unmarked")}</Hint>
              </Pressable>
              <Action label="Remove" onPress={() => update({ codes: entry.codes.filter((k) => k !== code) })} />
            </View>
          ))}
          <Action
            label={picker ? "Done choosing" : "Add destinations"}
            icon={picker ? "check" : "plus"}
            onPress={() => pick(!picker)}
          />
          {picker && (
            <>
              <Field placeholder="Search countries or regions" value={query} onChangeText={search} />
              {matches.slice(0, 6).map(({ country }) => (
                <Pressable
                  accessibilityRole="button"
                  key={country.code}
                  style={{ paddingVertical: 12 }}
                  onPress={() => {
                    tick();
                    update({ codes: [...entry.codes, country.code] });
                    search("");
                    pick(false);
                  }}
                >
                  <Text style={{ color: c.primary, fontSize: 16 }}>
                    ＋ {getCountryFlag(country.code)} {country.name}
                  </Text>
                </Pressable>
              ))}
              {!matches.length && <Hint>No matching destinations left.</Hint>}
            </>
          )}
        </Panel>
        <Field
          value={entry.note}
          multiline
          textAlignVertical="top"
          maxLength={6000}
          style={{ minHeight: 126 }}
          placeholder={
            list
              ? "What makes this challenge special?"
              : plan
                ? "Itinerary, reservations and ideas"
                : "What do you want to remember?"
          }
          onChangeText={(note) => update({ note })}
        />
        <Panel>
          <Heading>{list ? "Cover photo" : "Photographs"}</Heading>
          {entry.photos.map((uri, i) => (
            <View key={i} style={{ gap: 6 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="View photo" onPress={() => view(uri)}>
                <Image source={{ uri }} style={{ width: "100%", height: 190, borderRadius: 15 }} />
              </Pressable>
              <Action
                label="Remove photo"
                onPress={() => update({ photos: entry.photos.filter((_, j) => i !== j) })}
              />
            </View>
          ))}
          {(!list || !entry.photos.length) && (
            <Action icon="image-plus" label="Add photo" onPress={() => void addPhoto()} disabled={busy} />
          )}
        </Panel>
        {!list && (
          <Panel>
            <Heading>Checklist</Heading>
            {entry.tasks.map((t, i) => (
              <View key={i} style={[kit.row, { flexWrap: "nowrap" }]}>
                <View style={{ flex: 1 }}>
                  <Action
                    icon={t.done ? "checkbox-marked" : "checkbox-blank-outline"}
                    label={t.title}
                    selected={t.done}
                    onPress={() =>
                      update({
                        tasks: entry.tasks.map((other, j) => (i === j ? { ...other, done: !other.done } : other)),
                      })
                    }
                  />
                </View>
                <Action label="Remove" onPress={() => update({ tasks: entry.tasks.filter((_, j) => i !== j) })} />
              </View>
            ))}
            <Field value={task} maxLength={150} onChangeText={setTask} placeholder="Add a task" />
            <Action
              label="Add task"
              disabled={!task.trim()}
              onPress={() => {
                update({ tasks: [...entry.tasks, { title: task.trim(), done: false }] });
                setTask("");
              }}
            />
          </Panel>
        )}
        <Action primary label="Save" disabled={busy} onPress={() => void commit()} />
        {initial && (
          <>
            <Action
              disabled={busy}
              label={remove ? "Confirm deletion" : "Delete entry"}
              onPress={() => (remove ? void commit(true) : confirm(true))}
            />
            {remove && (
              <>
                <Hint>This removes the entry and its photos. Map history stays unchanged.</Hint>
                <Action label="Keep entry" onPress={() => confirm(false)} />
              </>
            )}
          </>
        )}
      </ScrollView>
      <Modal visible={!!photo} onRequestClose={() => view(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: "#081623" }}>
          {photo && <Image source={{ uri: photo }} resizeMode="contain" style={{ flex: 1 }} />}
          <Action label="Close" onPress={() => view(null)} />
        </SafeAreaView>
      </Modal>
      <DestinationSheet code={selected} onClose={() => select(null)} />
    </KeyboardAvoidingView>
  );
}
