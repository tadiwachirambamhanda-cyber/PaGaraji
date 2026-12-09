# Our own map, like mockup A (the Havenly way)

## Goal
Every map in PaGaraji (Home, "Drop your pin", live location) looks like mockup A on both iPhone and Android: our greys, soft parks, quiet roads, no clutter, with light and dark versions. Today iPhone only gets Apple's muted style (PR #10), because Apple Maps can't be recoloured.

## Feature
"Custom map" follow-up to the map redesign (plans/2026-12-09-map-pins.md, mockups at https://claude.ai/artifact/PFtN5gZPJV8iYBkJs28UAG).
Done when: all three maps draw in our own colours on iPhone and Android inside Expo Go, Home keeps every behaviour from PR #9 (suburb tags, count circles, chips, preview card, find-me button), and the OpenStreetMap credit shows as the licence requires.

## How it works (in plain words)
We copy how Havenly's map was built (Havenly commit b29ab90, `src/screens/MapScreen.tsx`):
- **A web map inside the app.** The map runs in a WebView (a small browser window inside the app, `react-native-webview`, which Expo Go already includes). Havenly drew Mapbox there and recoloured every layer to its palette. That's why it worked in Expo Go and looked the same on both phones.
- **One change from Havenly:** instead of Mapbox (which needs an account and a token, and bills past its free tier), we use **MapLibre GL JS**, Mapbox's free open-source twin, with **OpenFreeMap** map data. That means no key, no sign-up, no view limits, and commercial use is allowed. OpenFreeMap has no uptime guarantee, so its address lives in one place and can be swapped for Mapbox or MapTiler later.
- **Recolouring:** like Havenly's `recolor()`, every road, park, water and label layer is painted in our palette after the map loads, with a light and a dark set. Shop icons, transit and 3D buildings are switched off.
- **Native parts stay native:** the chips, preview card, find-me button and request sheet stay as they are, drawn by the app on top of the map. Only the map and its tags live in the web window. The two talk through messages: "tag tapped", "map moved", "zoom to these".

## Steps
1. **The map page.** Add `react-native-webview` (`npx expo install`) and write `src/lib/map-html.ts`, which builds the web page: MapLibre GL JS, OpenFreeMap data, our light/dark recolouring, the visible map credit, and a small message bridge. *Check:* a script builds the page for light and dark and confirms it contains the tile address, the credit and no `undefined` values.
2. **A shared map component.** `src/components/web-map.tsx` wraps the WebView. It sends the page tags, the user's dot, the theme and camera moves, and passes back taps and map moves. *See:* Home shows our grey map in Expo Go on your iPhone.
3. **Home's tags on the new map.** Price tags with a point, count circles (our `map-clusters.ts`, now run inside the page from the visible area), the selected-tag ring, and your blue dot. Chips, card and find-me button keep working through messages. *See:* every tap from PR #9 works as before.
4. **"Drop your pin" on the new map.** A centre pin, with "Use this location" reading the map's centre. *See:* the spot saves as before.
5. **Live location on the new map.** Both people's dots. *See:* a chat with a shared location shows both dots.
6. **Remove the old map library.** Delete `react-native-maps` and `src/lib/map-style.ts`. *Check:* nothing imports them.
7. **Checks, phone test, /codex-review, /pr.**

## Files
- New: `src/lib/map-html.ts`, `src/components/web-map.tsx`, a small check script in `scripts/`
- Change: `package.json`, `package-lock.json`, `app.json` (drop the react-native-maps plugin if listed), `src/components/home-map.tsx`, `src/components/location-picker-map.tsx`, `src/components/live-location-panel.tsx`
- Remove: `src/lib/map-style.ts`, the `react-native-maps` package
- No database changes. No new keys or secrets.

## Checks
- `npm run typecheck`, `npm run lint`, `npx expo-doctor` and `npx expo export --platform all --output-dir dist` all pass.
- The map-page check script passes for light and dark.
- `grep -r react-native-maps src package.json` finds nothing.
- On your phone in Expo Go:
  - Home looks like mockup A in light mode and has a matching dark version.
  - Tags sit in their suburbs, crowded tags merge into circles that zoom in when tapped, and chips filter with matching counts.
  - Tapping a tag opens the card, the card opens the page, and tapping empty map closes it.
  - The find-me button moves to your blue dot.
  - "Drop your pin" saves the right spot, and a chat's live map shows both dots.
  - The OpenStreetMap credit is visible in a corner.
  - Panning and pinching feel smooth.
- The website still shows the "Open PaGaraji on your phone" message (a real web map is a later feature, see Not doing).

## What could break
- **Step 3 is the riskiest.** Taps now travel from the web window to the app as messages. A slow or dropped message would show as a tag that doesn't open its card, which only the phone check reveals.
- **Speed:** a web map can feel a little less smooth than Apple Maps on older phones, and it needs an internet connection to load the map script the first time. Havenly ran fine this way.
- **If OpenFreeMap is down:** the background goes blank, but the tags, chips and sheet still work. The fix is the one address in `map-html.ts`.

## Not doing
- A real map on the website. It becomes easy after this, since it's the same web page, but it's its own small feature.
- Mapbox (account, token, billing). It's the fallback if OpenFreeMap disappoints.
- A development build or the $99 Apple account. Not needed this way.
- Offline maps, 3D buildings, directions.

## Questions
None. The earlier questions (Apple account, Expo account) no longer apply, because this way runs in Expo Go.
