import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useThemePreference } from "../hooks/useThemePreference";
import { getCountryStatusLabel } from "../utils/countryHelpers";
import type { CountryRecord } from "../data/countries";
import type { CountryStatus } from "../theme/types";

interface CountryInfoSheetProps {
  country: CountryRecord;
  status: CountryStatus;
  onClose: () => void;
  onShowOnMap?: () => void;
  onSelectStatus: (status: CountryStatus) => Promise<void>;
}

const COUNTRY_STATUS_ORDER = ["visited", "wishlisted", "unmarked"] as const;

function assertNever(value: never): never {
  throw new Error(`Unhandled country status option: ${value}`);
}

function getActionOptionLabel(status: CountryStatus): string {
  switch (status) {
    case "visited":
      return "Mark as visited";
    case "wishlisted":
      return "Add to wishlist";
    case "unmarked":
      return "Clear status";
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
  onClose,
  onShowOnMap,
  onSelectStatus,
}: CountryInfoSheetProps) {
  const { theme } = useThemePreference();
  const insets = useSafeAreaInsets();
  const [pendingStatus, setPendingStatus] = useState<CountryStatus | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const badgeBackgroundColor = {
    unmarked: theme.colors.cardAlt,
    visited: theme.colors.successSoft,
    wishlisted: theme.colors.warningSoft,
  }[status];
  const isWriting = pendingStatus !== null;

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
              <Text style={[styles.countryName, { color: theme.colors.text }]}>{country.name}</Text>
              <Text style={[styles.continentText, { color: theme.colors.textMuted }]}>
                {country.continent}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: badgeBackgroundColor,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: theme.colors.text },
                  ]}
                >
                  {getCountryStatusLabel(status)}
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
          {onShowOnMap ? (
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

          <View style={styles.actions}>
            {actionOptions.map((option) => {
              const selected = option.value === status;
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
                      backgroundColor: selected ? theme.colors.primarySoft : theme.colors.cardAlt,
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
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
    gap: 20,
    paddingHorizontal: 24,
    paddingTop: 22,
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
    paddingVertical: 8,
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
  actions: {
    gap: 12,
  },
  actionButton: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  actionLabel: {
    fontSize: 16,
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
