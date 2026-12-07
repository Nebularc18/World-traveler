import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Keyboard, Platform, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryInfoSheet } from "../components/CountryInfoSheet";
import { CountryList } from "../components/CountryList";
import { CountryStatusLoadState } from "../components/CountryStatusLoadState";
import { countries } from "../data/countries";
import { projectTerritoryCounts } from "../utils/territoryCounting";
import { CONTINENT_ORDER } from "../data/continents";
import { hasRegionPolygons } from "../data/regionMap";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import { getCountryByCode } from "../utils/countryHelpers";

export default function CountriesScreen() {
  const router = useRouter();
  const { continent, filter, counted } = useLocalSearchParams();
  const selectedContinent = CONTINENT_ORDER.find((item) => item === continent);
  const initialFilter =
    filter === "visited" ||
    filter === "lived" ||
    filter === "transited" ||
    filter === "wishlisted" ||
    filter === "unmarked"
      ? filter
      : "all";
  const { isHydrated, theme } = useThemePreference();
  const { loadState, statuses, regionStatuses, visitDates, territoryParents, setCountryStatus } = useCountryStatuses();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const selectedCountry = getCountryByCode(selectedCode);
  const countedTravel = useMemo(() => counted === "1"
    ? projectTerritoryCounts(countries, statuses, territoryParents)
    : null, [counted, statuses, territoryParents]);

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
          catalog={countedTravel?.countries ?? countries}
          continent={selectedContinent}
          initialFilter={initialFilter}
          onBack={goBack}
          onCountryPress={setSelectedCode}
          regionStatuses={regionStatuses}
          statuses={countedTravel?.statuses ?? statuses}
          visitDates={visitDates}
        />
      )}
      {loadState === "ready" && selectedCountry ? (
        <CountryInfoSheet
          key={selectedCountry.code}
          country={selectedCountry}
          countedStatus={countedTravel?.statuses[selectedCountry.code]}
          contributingTerritories={countedTravel?.contributors[selectedCountry.code]?.map((code) => ({
            code,
            status: statuses[code] ?? "unmarked",
          }))}
          onSelectTerritory={setSelectedCode}
          onClose={() => setSelectedCode(null)}
          onExploreRegionsOnMap={
            Platform.OS !== "web" && hasRegionPolygons(selectedCountry.code)
              ? () => {
                  const code = selectedCountry.code;
                  setSelectedCode(null);
                  router.dismissTo({ pathname: "/", params: { mapCountry: code, exploreRegions: "1" } });
                }
              : undefined
          }
          onManageRegions={() => {
            const code = selectedCountry.code;
            setSelectedCode(null);
            router.push({ pathname: "/country/[code]", params: { code } });
          }}
          onSelectStatus={(status) => setCountryStatus(selectedCountry.code, status)}
          onShowOnMap={
            Platform.OS === "web"
              ? undefined
              : () => {
                  setSelectedCode(null);
                  router.dismissTo({ pathname: "/", params: { mapCountry: selectedCountry.code } });
                }
          }
          regionStatuses={regionStatuses}
          status={statuses[selectedCountry.code] ?? "unmarked"}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
