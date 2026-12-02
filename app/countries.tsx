import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Keyboard, Platform, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryInfoSheet } from "../components/CountryInfoSheet";
import { CountryList } from "../components/CountryList";
import { CountryStatusLoadState } from "../components/CountryStatusLoadState";
import { CONTINENT_ORDER } from "../data/continents";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import { getCountryByCode } from "../utils/countryHelpers";

export default function CountriesScreen() {
  const router = useRouter();
  const { continent, filter } = useLocalSearchParams();
  const selectedContinent = CONTINENT_ORDER.find((item) => item === continent);
  const initialFilter = filter === "visited" || filter === "wishlisted" || filter === "unmarked" ? filter : "all";
  const { isHydrated, theme } = useThemePreference();
  const { loadState, statuses, setCountryStatus } = useCountryStatuses();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const selectedCountry = getCountryByCode(selectedCode);

  function goBack() {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      {loadState !== "ready" || !isHydrated ? (
        <CountryStatusLoadState onBack={goBack} />
      ) : (
        <CountryList
          key={JSON.stringify([selectedContinent, initialFilter])}
          continent={selectedContinent}
          initialFilter={initialFilter}
          onBack={goBack}
          onCountryPress={setSelectedCode}
          statuses={statuses}
        />
      )}
      {loadState === "ready" && selectedCountry ? (
        <CountryInfoSheet
          key={selectedCountry.code}
          country={selectedCountry}
          onClose={() => setSelectedCode(null)}
          onSelectStatus={(status) => setCountryStatus(selectedCountry.code, status)}
          onShowOnMap={Platform.OS === "web" ? undefined : () => {
            setSelectedCode(null);
            router.dismissTo({ pathname: "/", params: { mapCountry: selectedCountry.code } });
          }}
          status={statuses[selectedCountry.code] ?? "unmarked"}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
