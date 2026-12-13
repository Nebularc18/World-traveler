# World Traveler

World Traveler is an Expo React Native app for tracking where you have been and where you want to go. It uses a local political world map dataset, stores travel status on the device, and includes a personal passport, travel collections, and statistics.

## Features

- Interactive MapLibre world map on iOS, Android, and WebGL-enabled browsers with pinch zoom, pan, a status legend, and a reset button.
- Passport stamps with year filters, repeat visits, and a shortcut to the cumulative map through each year.
- Personal destination goals or automatic milestones. Goals follow territory counting preferences and are included in encrypted backups. Stamps preserve individual places.
- Map offers a rotatable globe, year-by-year playback, a distraction-free view and customizable colors.
- Passport includes a photo journal, an upcoming trip countdown, checklists and badges. Convert plans to journal entries when you travel. You choose whether to log the start date for all selected destinations.
- Discover offers personal recommendations, custom challenges, locally bundled photo collections with live progress and a shuffle button for wishlists with multiple destinations.
- Insights includes annual recaps and a longest streak of consecutive travel years. Distance and northernmost destination use representative map points. Distance skips ambiguous same-day sequences and requires full dates. The app does not record your route.
- Searchable country list with common name aliases and status filters on mobile and web.
- Visited and wishlist statuses for countries and territories, with optional repeat visit dates.
- Geostats imports for visited destinations and find dates, with an optional home country to exclude.
- Personal counting preferences for disputed territories.
- Local persistence with files and AsyncStorage on mobile and IndexedDB on web.
- Travel history backup and restore from Settings.
- Travel stats with country lists for visited, wishlist, and continent totals.
- Light, dark, and system theme preferences.
- Expo Router tab navigation.
- Generated local map data for countries, territories, and administrative regions.

## Backups and migration

Settings → Encrypted backups keeps the latest local copy and one from the previous active day. Automatic saves run while the app is open. They include travel history, journal photos, plans, collections, map preferences and goals. The working library is stored locally. Encryption applies to backup files. There is no automatic cloud upload.

To move devices, choose Export and save the file outside the app. Use Show recovery key and keep the key separately. On the new device choose Import, enter the original key, select the file and review the preview before merging. Matching entries and statuses take the backup values. Unrelated entries remain. Keep both the file and key before uninstalling or clearing site data. On mobile the recovery key uses SecureStore. On web it lives in the same site's IndexedDB and requires HTTPS or localhost. The separate legacy history export is unencrypted and excludes the journal and plans.

Journal photos are resized to a maximum of 1280 pixels on the longest side and stored as JPEG data URLs up to 900,000 characters each. The library limit is 30 MiB and the encrypted archive limit is 48 MiB.

## Tech Stack

- Expo SDK 55
- React Native and TypeScript
- Expo Router
- Expo development builds with `expo-dev-client`
- `@maplibre/maplibre-react-native` for native map rendering and gestures
- `maplibre-gl` for the web map with local GeoJSON
- AsyncStorage for local data

## Getting Started

Install dependencies:

```sh
npm install
```

Rebuild the development client for this version with `npm run android` or `npm run ios`. It includes new native modules for encryption, key storage, photo processing, SVG and haptics. Keep the existing application ID and installed data when upgrading.

To start Metro for a compatible development build:

```sh
npm run start
```

Build and run the Android development build:

```sh
npm run android
```

Run on iOS:

```sh
npm run ios
```

Run on web:

```sh
npm run web
```

## Scripts

```sh
npm run start
```

Starts Metro for a development build client.

```sh
npm run android
```

Builds and runs the Android development build. The helper script detects the Android SDK and writes `android/local.properties` when possible.

```sh
npm run ios
```

Builds and runs the iOS development build.

```sh
npm run web
```

Starts the Expo web server.

```sh
npm run lint
```

Runs ESLint.

```sh
npm run typecheck
```

Runs TypeScript checks without emitting files.

```sh
npm run generate:world-data
```

Regenerates the local country metadata and GeoJSON map source.

```sh
npm run doctor
```

Runs Expo Doctor.

## World Map Data

The generator uses `world-countries`, `world-atlas`, and `topojson-client` to write the country catalog to `data/countries.ts` and the native map geometry to `data/worldMap.ts`. Both files use the same set of tracked countries.

The country catalog covers UN member and observer states, Antarctica, and selected territories. The extra territory catalog and default counting choices live in `data/territoryOptions.json`. Counting preferences affect travel statistics while map shapes and saved visit locations follow the geographic data.

The generator uses `world-atlas` polygons where available. `data/territoryTopology.json` contains selected and simplified polygons from the [Natural Earth 5.1.2 map units and disputed areas layers](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson).

## Project Structure

```text
app/         Expo Router layouts and tab screens
components/  Reusable UI components
data/        Generated map data and country helpers
hooks/       Theme and country status providers
scripts/     Local data generation and environment helpers
storage/     Local storage and encrypted archive adapters
theme/       Theme tokens and types
utils/       Stats and country status helpers
assets/      App icons and splash assets
```

## License

This project is licensed under the terms in `LICENSE`.
