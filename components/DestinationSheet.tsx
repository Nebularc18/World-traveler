import { useRouter } from "expo-router";
import { hasRegionPolygons } from "../data/regionMap";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { getCountryByCode } from "../utils/countryHelpers";
import { CountryInfoSheet } from "./CountryInfoSheet";

export function DestinationSheet({ code, onClose }: { code: string | null; onClose: () => void }) {
  const router = useRouter();
  const { statuses, regionStatuses, setCountryStatus } = useCountryStatuses();
  const country = getCountryByCode(code);
  if (!country) return null;
  function showMap(regions: boolean) {
    onClose();
    router.navigate({ pathname: "/", params: { mapCountry: code!, exploreRegions: regions ? "1" : "0" } });
  }
  return (
    <CountryInfoSheet
      key={country.code}
      country={country}
      onClose={onClose}
      onExploreRegionsOnMap={hasRegionPolygons(country.code) ? () => showMap(true) : undefined}
      onManageRegions={() => {
        onClose();
        router.push({ pathname: "/country/[code]", params: { code: country.code } });
      }}
      onSelectStatus={(status) => setCountryStatus(country.code, status)}
      onShowOnMap={() => showMap(false)}
      regionStatuses={regionStatuses}
      status={statuses[country.code] ?? "unmarked"}
    />
  );
}
