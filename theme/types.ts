import type { ColorSchemeName } from "react-native";

export type CountryStatus = "unmarked" | "wishlisted" | "transited" | "visited" | "lived";
export type StoredCountryStatus = Exclude<CountryStatus, "unmarked">;
export type RegionStatus = "unmarked" | "wishlisted" | "visited";
export type StoredRegionStatus = Exclude<RegionStatus, "unmarked">;
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedThemeName = Exclude<ThemePreference, "system">;

export type CountryStatusMap = Partial<Record<string, StoredCountryStatus>>;
export type RegionStatusMap = Partial<Record<string, StoredRegionStatus>>;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  card: string;
  cardAlt: string;
  text: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  lived: string;
  livedSoft: string;
  transited: string;
  transitedSoft: string;
  cover: string;
  onCover: string;
  coverAccent: string;
  onCoverAccent: string;
  coverOverlay: string;
  coverTrack: string;
  photoOverlay: string;
  photoBadge: string;
  globeBackground: string;
  globeHighlight: string;
  globeShadow: string;
  mapOcean: string;
  mapUnmarked: string;
  mapVisited: string;
  mapLived: string;
  mapTransited: string;
  mapHome: string;
  mapWishlisted: string;
  mapStroke: string;
  mapSelection: string;
  overlay: string;
  shadow: string;
}

export interface AppTheme {
  isDark: boolean;
  preference: ThemePreference;
  resolvedScheme: ResolvedThemeName;
  colors: ThemeColors;
}

export interface ThemeContextValue {
  isHydrated: boolean;
  theme: AppTheme;
  preference: ThemePreference;
  systemColorScheme: ColorSchemeName;
  setPreference: (value: ThemePreference) => Promise<void>;
}
