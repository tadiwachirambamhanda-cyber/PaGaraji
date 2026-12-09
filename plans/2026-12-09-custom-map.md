# Our own map, like mockup A

## Goal
Every map in PaGaraji (Home, "Drop your pin", live location) looks like mockup A on both iPhone and Android: our greys, soft parks, quiet roads, no clutter, with light and dark versions. Today iPhone only gets Apple's muted style (PR #10), because Apple Maps can't be recoloured.

## Feature
"Custom map" follow-up to the map redesign (plans/2026-12-09-map-pins.md, mockups at https://claude.ai/artifact/PFtN5gZPJV8iYBkJs28UAG).
Done when: all three maps draw with our own style on iPhone and Android, Home keeps every behaviour from PR #9 (suburb tags, count circles, chips, preview card, find-me button), and the map credit (OpenStreetMap) shows as the licence requires.

## How it works (in plain words)
- **Map engine: MapLibre** (`@maplibre/maplibre-react-native`, v11.5.2, free and open source). It draws the map itself from raw map data, so we control every colour. It supports Expo through its own plugin and needs React Native 0.80 or later; we have 0.88.1.
- **Map data: OpenFreeMap** (https://openfreemap.org), free with no key, no sign-up and no view limits. Commercial use is allowed. It has no uptime guarantee and can stop without notice, so the data address lives in one file and can be swapped for a paid provider (e.g. MapTiler) or our own server later.
- **Our style:** a light and a dark style in our own code, using the app's palette (#ECEDEA ground, white roads, #D9E3D4 parks, muted labels), built on OpenFreeMap's data layers.
- **The catch:** MapLibre can't run inside Expo Go. We need our own test version of the app (a "development build", made with Expo's free EAS build service). After installing it once, you open the app from that instead of Expo Go, and code changes still appear live like now.

## Steps
1. **Our own test app.** Add `expo-dev-client`, MapLibre and its plugin, the app's IDs (`com.pagaraji.app`), and an `eas.json` build file. Build one Android and one iPhone test version (iPhone as per Question 1). *See:* the app opens from the new test version and Home works as today.
2. **Map style.** Write `src/data/map-style.ts` with the light and dark styles, pointing at OpenFreeMap's data. *Check:* a script runs MapLibre's style checker over both styles with no errors.
3. **Home map on MapLibre.** Move Home to MapLibre with the same behaviour: suburb tags as on-map views, our count circles (`map-clusters.ts` keeps working from the visible area), chips, preview card, find-me button, your blue dot, and dark mode. *See:* on the phone, Home looks like mockup A and every tap from PR #9 still works.
4. **"Drop your pin" on MapLibre.** Same centre-pin behaviour, our style. *See:* moving the map and tapping "Use this location" saves the spot as before.
5. **Live location on MapLibre.** Both people's dots on our style. *See:* a chat with a shared location shows both dots.
6. **Remove the old map library.** Delete `react-native-maps` and the Apple/Google style file from PR #10/#9. *Check:* nothing imports it, and typecheck, lint, expo-doctor and export pass.
7. **Checks, phone test, /codex-review, /pr.**

## Files
- New: `eas.json`, `src/data/map-style.ts`, a small style-check script in `scripts/`
- Change: `package.json`, `package-lock.json`, `app.json` (plugins, app IDs), `src/components/home-map.tsx`, `src/components/location-picker-map.tsx`, `src/components/live-location-panel.tsx`
- Remove: `src/lib/map-style.ts`, the `react-native-maps` package
- No database changes. No new keys or secrets (OpenFreeMap needs none).

## Checks
- `npm run typecheck`, `npm run lint`, `npx expo-doctor` and `npx expo export --platform all --output-dir dist` all pass.
- The style checker reports no errors for the light and dark styles.
- `grep -r react-native-maps src package.json` finds nothing.
- On the phone, in the new test app:
  - Home looks like mockup A in light mode and has a matching dark version.
  - Tags sit in their suburbs, crowded tags merge into circles that zoom in when tapped, chips filter with matching counts, and the card opens, opens the page, and closes.
  - The find-me button moves to your blue dot.
  - "Drop your pin" saves the right spot, and a chat's live map shows both dots.
  - The map credit (OpenStreetMap) is visible in a corner.
  - Panning and zooming feel smooth on both phones.
- The website still shows the "Open PaGaraji on your phone" message.

## What could break
- **Step 1 is the riskiest.** Leaving Expo Go changes how you open and test the app every day from now on, and an iPhone test build has Apple requirements (Question 1).
- **Step 3 could change how taps on tags behave**, because MapLibre handles on-map views differently from the old library. Only the phone check can confirm it.
- If OpenFreeMap is down, the map background goes blank (tags, chips and the sheet still work). The swap point in `map-style.ts` is the fix.

## Not doing
- A real map on the website. It keeps the phone-only message; MapLibre has a web version, but that's its own feature.
- Offline maps, 3D buildings, or turn-by-turn directions.
- Running our own map-data server or paying a provider. That's for later, if OpenFreeMap becomes a problem.
- App Store / Play Store release builds. The test builds here are only for you.

## Questions
1. **How do you want to test on iPhone?** Installing our own test app on a real iPhone needs an Apple Developer account, which costs **$99 a year**. You'll need one anyway to put PaGaraji in the App Store. Free alternatives:
   - **(a)** Use the iPhone simulator on this Mac. It needs Xcode, a free download of about 15 GB.
   - **(b)** Test on an Android phone only for now.

   My recommendation: if the App Store is planned, get the Apple account now. If not, (a).
2. **Do you have an Expo account?** The free plan covers our builds. You sign in yourself when the build asks; I'll show you exactly where.
