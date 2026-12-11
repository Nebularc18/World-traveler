import { VisitDates } from "./VisitDates";
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { MAX_COUNTRY_NOTE_LENGTH } from "../storage/countryStatusData";
import { disputedTerritoryOptions, getTerritoryParent } from "../utils/territoryCounting";
import { countriesByCode, type CountryRecord } from "../data/countries";
import { getCountryDivisionLabel, getRegionsForCountry } from "../data/regions";
import { useThemePreference } from "../hooks/useThemePreference";
import type { CountryStatus, RegionStatusMap } from "../theme/types";
import { getCountryFlag, getCountryStatusLabel } from "../utils/countryHelpers";
import { countCountryRegions } from "../utils/regionStatusChange";
import { percentage } from "../utils/stats";

interface CountryInfoSheetProps {
  country: CountryRecord;
  status: CountryStatus;
  countedStatus?: CountryStatus;
  contributingTerritories?: { code: string; status: CountryStatus }[];
  onSelectTerritory?: (code: string) => void;
  regionStatuses?: RegionStatusMap;
  onClose: () => void;
  onShowOnMap?: () => void;
  onManageRegions?: () => void;
  onExploreRegionsOnMap?: () => void;
  onSelectStatus: (status: CountryStatus) => Promise<void>;
}

const COUNTRY_STATUS_ORDER = ["visited", "lived", "transited", "wishlisted", "unmarked"] as const;

function assertNever(value: never): never {
  throw new Error(`Unhandled country status option: ${value}`);
}

function getActionOptionLabel(status: CountryStatus): string {
  switch (status) {
    case "visited":
      return "Visited";
    case "lived":
      return "Lived";
    case "transited":
      return "Transited";
    case "wishlisted":
      return "Wishlist";
    case "unmarked":
      return "Clear";
    default:
      return assertNever(status);
  }
}

const actionOptions = COUNTRY_STATUS_ORDER.map((value) => ({
  label: getActionOptionLabel(value),
  value,
}));

export function CountryInfoSheet({
  country,
  status,
  countedStatus = status,
  contributingTerritories = [],
  onSelectTerritory,
  regionStatuses = {},
  onClose,
  onShowOnMap,
  onManageRegions,
  onExploreRegionsOnMap,
  onSelectStatus,
}: CountryInfoSheetProps) {
  const { theme } = useThemePreference();
  const { homeCountry, notes, setCountryNote, territoryParents } = useCountryStatuses();
  const countedAs = getTerritoryParent(country.code, territoryParents);
  const insets = useSafeAreaInsets();
  const [pendingStatus, setPendingStatus] = useState<CountryStatus | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const savedNote = notes[country.code] ?? "";
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const flag = getCountryFlag(country.code);
  const isHome = homeCountry === country.code;
  const displayedNote = noteDraft ?? savedNote;
  const noteChanged = noteDraft !== null && noteDraft.trim() !== savedNote;

  const divisionLabel = useMemo(() => getCountryDivisionLabel(country.code), [country.code]);
  const countryRegions = useMemo(() => getRegionsForCountry(country.code), [country.code]);
  const regionCounts = useMemo(
    () => countCountryRegions(regionStatuses, country.code),
    [country.code, regionStatuses],
  );
  const visitedRegions = useMemo(
    () => countryRegions.filter((region) => regionStatuses[region.code] === "visited"),
    [countryRegions, regionStatuses],
  );
  const visitedPct = percentage(regionCounts.visited, regionCounts.total);

  const badgeBackgroundColor = {
    unmarked: theme.colors.cardAlt,
    lived: theme.colors.livedSoft,
    visited: theme.colors.successSoft,
    transited: theme.colors.transitedSoft,
    wishlisted: theme.colors.warningSoft,
  }[countedStatus];
  const isWriting = pendingStatus !== null;
  const pluralLower = divisionLabel.plural.toLowerCase();

  async function handleSaveNote(nextNote = displayedNote) {
    setSavingNote(true);
    setNoteError(null);
    try {
      await setCountryNote(country.code, nextNote);
      setNoteDraft(null);
    } catch {
      setNoteError("Couldn't save the note. Try again.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <Modal
      aria-label={`${country.name} travel status`}
      animationType="none"
      onRequestClose={() => {
        if (!isWriting) {
          onClose();
        }
      }}
      transparent
    >
      <View style={[styles.modalRoot, { paddingTop: insets.top }]}>
        <Pressable
          accessible={false}
          onPress={isWriting ? undefined : onClose}
          style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
        />
        <ScrollView
          accessibilityViewIsModal
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.sheetContent, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <Text style={[styles.countryName, { color: theme.colors.text }]}>
                {flag ? `${flag} ` : ""}{country.name}
              </Text>
              <Text style={[styles.continentText, { color: theme.colors.textMuted }]}>
                {country.continent}{isHome ? " · Home" : ""}
              </Text>
              {disputedTerritoryOptions[country.code] ? (
                <Text style={[styles.continentText, { color: theme.colors.textMuted }]}>
                  {countedAs === country.code ? "Counts separately" : `Counts as ${countriesByCode[countedAs].name}`}
                </Text>
              ) : null}
            </View>
            <View style={styles.headerActions}>
              <View style={[styles.badge, { backgroundColor: badgeBackgroundColor }]}>
                <Text style={[styles.badgeText, { color: theme.colors.text }]}>
                  {getCountryStatusLabel(countedStatus)}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Close"
                accessibilityRole="button"
                disabled={isWriting}
                hitSlop={10}
                onPress={isWriting ? undefined : onClose}
                style={[
                  styles.closeButton,
                  {
                    backgroundColor: theme.colors.cardAlt,
                    borderColor: theme.colors.border,
                    opacity: isWriting ? 0.5 : 1,
                  },
                ]}
              >
                <MaterialCommunityIcons color={theme.colors.textMuted} name="close" size={18} />
              </Pressable>
            </View>
          </View>

          {onSelectTerritory && contributingTerritories.length > 0 ? (
            <View style={[styles.regionsCard, { backgroundColor: theme.colors.cardAlt, borderColor: theme.colors.border }]}>
              <Text style={[styles.regionsTitle, { color: theme.colors.text }]}>Territories counted here</Text>
              {contributingTerritories.map(({ code, status: territoryStatus }) => (
                <Pressable
                  accessibilityRole="button"
                  disabled={isWriting}
                  key={code}
                  onPress={() => onSelectTerritory(code)}
                  style={styles.mapAction}
                >
                  <Text style={[styles.actionLabel, { color: theme.colors.primary }]}>{countriesByCode[code].name}</Text>
                  <Text style={{ color: theme.colors.textMuted }}>{getCountryStatusLabel(territoryStatus)}</Text>
                  <MaterialCommunityIcons color={theme.colors.textMuted} name="chevron-right" size={18} />
                </Pressable>
              ))}
            </View>
          ) : null}
          {contributingTerritories.length > 0 ? (
            <Text style={[styles.continentText, { color: theme.colors.textMuted }]}>
              Status for {country.name} itself
            </Text>
          ) : null}
          <View style={styles.actionsRow}>
            {actionOptions.map((option) => {
              const selected = option.value === status;
              const selectedBg =
                option.value === "lived"
                  ? theme.colors.livedSoft
                  : option.value === "visited"
                    ? theme.colors.successSoft
                    : option.value === "transited"
                      ? theme.colors.transitedSoft
                      : option.value === "wishlisted"
                        ? theme.colors.warningSoft
                        : theme.colors.primarySoft;
              const selectedBorder =
                option.value === "lived"
                  ? theme.colors.lived
                  : option.value === "visited"
                    ? theme.colors.success
                    : option.value === "transited"
                      ? theme.colors.transited
                      : option.value === "wishlisted"
                        ? theme.colors.warning
                        : theme.colors.primary;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ busy: option.value === pendingStatus, selected }}
                  disabled={isWriting || selected}
                  key={option.value}
                  onPress={async () => {
                    if (selected || isWriting) {
                      return;
                    }

                    setSaveFailed(false);
                    setPendingStatus(option.value);

                    try {
                      await onSelectStatus(option.value);
                      onClose();
                    } catch {
                      setSaveFailed(true);
                    } finally {
                      setPendingStatus(null);
                    }
                  }}
                  style={[
                    styles.actionButton,
                    {
                      backgroundColor: selected ? selectedBg : theme.colors.cardAlt,
                      borderColor: selected ? selectedBorder : theme.colors.border,
                      opacity: isWriting ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                    {option.value === pendingStatus ? "Saving…" : option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <VisitDates code={country.code} />

          <View style={styles.noteSection}>
            <Text style={[styles.regionsTitle, { color: theme.colors.text }]}>Note</Text>
            <TextInput
              accessibilityLabel={`Note for ${country.name}`}
              editable={!savingNote && !isWriting}
              maxLength={MAX_COUNTRY_NOTE_LENGTH}
              multiline
              onChangeText={(text) => setNoteDraft(text === savedNote ? null : text)}
              placeholder="Add a personal note or reminder..."
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.noteInput,
                {
                  backgroundColor: theme.colors.cardAlt,
                  borderColor: theme.colors.border,
                  color: theme.colors.text,
                },
              ]}
              textAlignVertical="top"
              value={displayedNote}
            />
            {noteChanged || savedNote.length > 0 ? (
              <View style={styles.noteActions}>
                {noteChanged ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={savingNote || isWriting}
                    onPress={() => void handleSaveNote()}
                    style={[
                      styles.noteButton,
                      { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
                    ]}
                  >
                    <Text style={{ color: theme.colors.primary, fontWeight: "600" }}>
                      {savingNote ? "Saving…" : "Save note"}
                    </Text>
                  </Pressable>
                ) : null}
                {savedNote.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={savingNote || isWriting}
                    onPress={() => void handleSaveNote("")}
                    style={[
                      styles.noteButton,
                      { backgroundColor: theme.colors.cardAlt, borderColor: theme.colors.border },
                    ]}
                  >
                    <Text style={{ color: theme.colors.textMuted, fontWeight: "600" }}>Clear note</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            {noteError ? (
              <Text accessibilityRole="alert" style={{ color: theme.colors.warning }}>
                {noteError}
              </Text>
            ) : null}
          </View>

          {regionCounts.total > 0 ? (
            <View
              style={[
                styles.regionsCard,
                { backgroundColor: theme.colors.cardAlt, borderColor: theme.colors.border },
              ]}
            >
              <View style={styles.regionsHeader}>
                <Text style={[styles.regionsTitle, { color: theme.colors.text }]}>
                  {divisionLabel.plural}
                </Text>
                <Text style={[styles.regionsCount, { color: theme.colors.textMuted }]}>
                  {regionCounts.visited} / {regionCounts.total} visited
                </Text>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: theme.colors.surface }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: theme.colors.mapVisited,
                      width: `${Math.min(100, visitedPct)}%`,
                    },
                  ]}
                />
              </View>

              {visitedRegions.length > 0 ? (
                <View style={styles.chipsRow}>
                  {visitedRegions.slice(0, 4).map((region) => (
                    <View
                      key={region.code}
                      style={[
                        styles.chip,
                        { backgroundColor: theme.colors.successSoft, borderColor: theme.colors.success },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: theme.colors.text }]}>{region.name}</Text>
                    </View>
                  ))}
                  {visitedRegions.length > 4 ? (
                    <View
                      style={[
                        styles.chip,
                        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: theme.colors.textMuted }]}>
                        +{visitedRegions.length - 4} more
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <View style={styles.regionButtonsRow}>
                {onManageRegions ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={isWriting}
                    onPress={onManageRegions}
                    style={[
                      styles.regionActionButton,
                      { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                    ]}
                  >
                    <MaterialCommunityIcons
                      color={theme.isDark ? theme.colors.background : "#FFFFFF"}
                      name="format-list-checks"
                      size={18}
                    />
                    <Text
                      style={[
                        styles.regionActionPrimaryText,
                        { color: theme.isDark ? theme.colors.background : "#FFFFFF" },
                      ]}
                    >
                      Pick {pluralLower}
                    </Text>
                  </Pressable>
                ) : null}

                {onExploreRegionsOnMap ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={isWriting}
                    onPress={onExploreRegionsOnMap}
                    style={[
                      styles.regionActionButton,
                      { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                    ]}
                  >
                    <MaterialCommunityIcons color={theme.colors.primary} name="map-search-outline" size={18} />
                    <Text style={[styles.regionActionSecondaryText, { color: theme.colors.text }]}>
                      Explore on map
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {onShowOnMap && !onExploreRegionsOnMap ? (
            <Pressable
              accessibilityRole="button"
              disabled={isWriting}
              onPress={onShowOnMap}
              style={[styles.mapAction, isWriting && styles.disabled]}
            >
              <MaterialCommunityIcons color={theme.colors.primary} name="map-marker-outline" size={20} />
              <Text style={[styles.actionLabel, { color: theme.colors.primary }]}>Show on map</Text>
            </Pressable>
          ) : null}

          {saveFailed ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.warning }}>
              Couldn&apos;t save the status. Try again.
            </Text>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    alignSelf: "center",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    flexGrow: 0,
    maxHeight: "100%",
    maxWidth: 720,
    width: "100%",
  },
  sheetContent: {
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  headerActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  countryName: {
    fontSize: 26,
    fontWeight: "700",
  },
  continentText: {
    fontSize: 15,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  closeButton: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionButton: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 44,
    minWidth: "30%",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  noteSection: {
    gap: 8,
  },
  noteInput: {
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 15,
    minHeight: 76,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noteActions: {
    flexDirection: "row",
    gap: 8,
  },
  noteButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  regionsCard: {
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    padding: 14,
  },
  regionsHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  regionsTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  regionsCount: {
    fontSize: 14,
    fontWeight: "600",
  },
  progressTrack: {
    borderRadius: 999,
    height: 7,
    overflow: "hidden",
  },
  progressFill: {
    borderRadius: 999,
    height: "100%",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  regionButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },
  regionActionButton: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  regionActionPrimaryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  regionActionSecondaryText: {
    fontSize: 14,
    fontWeight: "600",
  },
  mapAction: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 8,
    minHeight: 44,
  },
  disabled: { opacity: 0.6 },
});
