# Plan: everyday places on the map (schools, clinics, food, shops…)

Date: 2026-12-09 · Branch: `feature/map-places`

## Goal

When you zoom into a street, the map shows the everyday places people use to find their way: schools, hospitals and clinics, restaurants and cafés, shops and supermarkets, banks, police, churches, hotels and bus stops. They show as small grey badges in our own style. Garages and fuel stay as the bright orange and green badges, so they still stand out. Zoomed out to the whole city, the map stays as clean as it is now.

## Feature

Follow-up to the custom map (`plans/2026-12-09-custom-map.md`). The owner chose option 1 on 2026-12-09: our own matching icons, not the busier ready-made "Liberty" style.

Done when:
- the places above show as grey badges from street zoom on Home, "Drop your pin" and live location, in light and dark mode;
- garages and fuel still win when badges would overlap;
- the price tags still sit on top of everything.

## How it works (in plain words)

- **Where the places come from.** The map data we already download (OpenFreeMap) lists places of interest, each with a type such as `school`, `hospital` or `restaurant`. Our plain map style simply never draws them. We already draw two types ourselves, garages and fuel, as round badges painted on a tiny canvas inside the map page. This plan adds more badge pictures the same way and draws them in a second, quieter layer.
- **One grey look.**
  - Every new badge is the same small grey circle with a white symbol, smaller than the garage and fuel badges. The symbol tells you what it is: a book for schools, a cross for health, a fork and knife for food, a bag for shops, and so on.
  - In dark mode the grey is darker.
  - No new colours, so the map stays calm and the orange still belongs to prices and garages.
- **Not too many.**
  - The places appear only from street zoom (zoom 15).
  - Their names appear only when you zoom in one step more (zoom 16).
  - When badges would collide, the map hides the less important ones. The data ranks each place, and we keep the better-known ones.
  - Garages and fuel are placed first, so they're never hidden by a café.

## Steps

1. **Group the place types.** In `src/lib/map-html.ts`, map each OpenFreeMap place type to one of ten groups:

   | Group | Place types |
   |---|---|
   | school | school, college |
   | health | hospital, pharmacy, dentist, doctors |
   | food | restaurant, fast_food, cafe, bar, ice_cream |
   | shop | shop, grocery, clothing_store, hardware, furniture and similar |
   | bank | bank |
   | police | police |
   | worship | place_of_worship |
   | lodging | lodging |
   | bus | bus |
   | park | park, playground, stadium |

   Garages and fuel stay as they are. Anything else isn't drawn.

   *Check:* the map-page check script confirms the grouping is in the page.
2. **Draw the ten grey badges.**
   - Add `iconPlace` (grey) to the light and dark palettes, plus one white line symbol per group.
   - The badges are drawn by the same `addIcon` code as garages and fuel, at size 24 instead of 30.

   *See:* a test page shows all twelve badges side by side, in light and dark.
3. **Add the quiet layer.**
   - A new `pg-poi` layer: grey badges from zoom 15, names from zoom 16, less important places hidden when crowded.
   - It's placed under the garage and fuel layer, so those win any collision.
   - The price tags are separate, so they're unaffected and stay on top.

   *See:* the test page zoomed into central Harare shows schools, food, shops and banks as grey badges. Zoomed out to the city, there are none.
4. **Check it on all three maps.**
   - Home, "Drop your pin" and live location all use the same map page, so they all get the places.
   - Price tags, count circles, tapping a tag and find-me still work.

   *See:* Expo Go on your phone.

## Files

- `src/lib/map-html.ts`: place groups, badge symbols, palette colour and the new layer
- `scripts/check-map-page.mts`: also checks for the new layer and groups

## Checks

| Check | How | Expected |
|---|---|---|
| Project checks | `npm run typecheck`, `npm run lint`, `npx expo-doctor`, `npx expo export --platform all` | All pass |
| Map page check | `node --experimental-strip-types scripts/check-map-page.mts` | Light and dark PASS, including `pg-poi` |
| Badges | Test page in the browser, light and dark | Ten grey badges plus the orange garage and green fuel badges, symbols readable |
| Street zoom | Test page at zoom 16 over central Harare | Grey badges with names; no pile-ups; garages and fuel still visible |
| City zoom | Test page at zoom 12 | No grey badges (as clean as today) |
| Phone (you) | Expo Go: Home, zoom into a street; dark mode on | Places show, tags and taps work as before |

The map only runs on the phone, not on the website (the site shows "Open PaGaraji on your phone"). So I check it on a temporary test page served by the dev server, deleted before committing, as we did for the custom map.

## What could break

- **Crowding:** too many badges in busy areas (town centre). The fixes are already in the plan: hide on collision, keep the better-ranked places, and names only from zoom 16. If it's still busy, I'll raise the start zoom.
- **Hidden garages:** a grey badge could hide a garage. Garages are placed first, which prevents this; the street-zoom check confirms it.

## Not doing

- **Tapping a place:** places don't open anything, the same as garage and fuel badges today.
- **Search:** no searching for places.
- **Filters:** no buttons to show or hide types.
- **Other place types:** no tourist sights, toilets, ATMs or other extra categories.
- **Other map changes:** no change to roads, colours or the price tags.

## Questions

None: option 1 was chosen, and the categories follow what the owner listed (restaurants, schools, "all that other stuff").

## Changes from the plan

- Steps 1–3 were built in one commit: the groups, badges and layer are one small change in `src/lib/map-html.ts`.
- The food group also includes `beer` (beer gardens), and the shop group includes bakeries, butchers, shoes, jewellery, books, gifts, florists, opticians and bottle stores. All of them are in the map data for Harare.

## Verification (2026-12-09)

| Check | Result |
|---|---|
| Project checks | Typecheck and lint pass; `expo-doctor` 20/20; `expo export --platform all` builds |
| Map page check | Light and dark PASS, including `pg-poi` and all ten badge names |
| Street zoom (16, central Harare, light) | 30 grey badges drawn: shops, banks, food, hotels, churches, health, park; plus 1 garage (Dulys) and 4 fuel stations still shown in colour |
| Names (zoom 17) | Place names under the badges (e.g. Miekles Hotel, Africa Unity Square) |
| City zoom (11) | 0 grey badges: as clean as before |
| Dark mode (zoom 16.3) | Darker grey badges, names readable |
| Phone | Owner to check in Expo Go (Home → zoom into a street) |

The test pages were temporary files in `public/`, deleted before this commit.

## Codex review

**Round 1 (2026-12-09):** `VERDICT: PASS`, no findings. The brief asked it to look at the style expressions (place groups, filter, sort order, layer order against garages and fuel), the badge drawing at both sizes, the palettes, and anything that could break the existing map.

## Follow-up: denser places (2026-12-09, branch `fix/denser-map-places`)

The owner found the places sparse on the phone. There were three causes:
- **Types left out:** about a third of the places in view had types we didn't draw (offices, council buildings, post offices, libraries, ATMs, cinemas, museums, sports grounds).
- **Spacing:** each badge kept a gap around itself, so neighbours on a busy street hid each other.
- **Late start:** nothing showed before zoom 15.

The fix:
- **Two new groups:** office (briefcase: offices, town hall, post office) and sights (star: attractions, museums, cinemas, galleries, monuments, theatres).
- **Wider groups:** school adds libraries and nurseries; bank adds ATMs; shop adds hairdressers, laundries and car parts; park adds gardens, sports grounds, pools and golf.
- **No gap** around each badge (`icon-padding: 0`).
- **Earlier start:** badges from zoom 14, at 75% size.

Measured on the central Harare test page:

| Zoom | Badges before | Badges after |
|---|---|---|
| 14 | 0 | 126 |
| 15 | 73 | 109 |
| 16 | 34 | 58 |

Garages and fuel still show in colour at every step. The city view (zoom 11) still has none.

**Codex review of the follow-up (2026-12-09):** `VERDICT: PASS`, no findings.
