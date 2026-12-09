# Plan: a new opening — charcoal splash and welcome screen

Date: 2026-12-09 · Branch: `feature/opening-screen`

## Goal

The new app icon is charcoal and orange. The first time someone opens PaGaraji they get a bold, premium first impression in the new "Name your price" look:
- a charcoal splash with the orange-and-white logo;
- then a charcoal welcome screen with two price tags that show the "name your price" idea at a glance.

The steps stay the same: pick your city, then "Find a part" or "I want to sell parts".

## Feature

Not in a feature list (the project has none). Done check: the splash and the welcome screen match mockup **B with C's price tags**, in light and dark mode, on a small and a large phone, and both buttons still lead where they lead today.

Mockups: https://claude.ai/artifact/DfV6avZKRJmdML2eZMu6Xt (welcome: artboard "B · Welcome"; splash: "B · Splash").

## Steps

1. **Charcoal splash.**
   - Make a new splash picture, `assets/images/splash-icon-v3.png`: the wordmark with an orange "Pa", the orange wrench and a white "Garaji", on a see-through background. It's drawn from an SVG by a small script, `scripts/make-brand-images.mts`, so it can be made again.
   - In `app.json`, set the splash background to charcoal `#211D18` and point it at the new picture. The old teal (`#0E7C7B`) goes from the splash.
   - *See it:* open the PNG, and run `npx expo config --type public`; it shows the new splash settings.
2. **Let one screen always use the dark colours.**
   - Add a small `ForceDarkColors` wrapper in `src/theme.ts`. Inside it, `useColors()` returns the dark palette, whatever the user's setting.
   - This lets the welcome screen reuse today's buttons and city chips, which already look right on dark, instead of copying them.
   - *See it:* typecheck passes, and nothing outside the wrapper changes.
3. **Price-tag picture.** New `src/components/price-tag-hero.tsx`:
   - a white "Brake pads · Corolla $35" tag, tilted, with a hole and an orange shadow;
   - a tilted orange "YOUR OFFER $30" tag.

   It's built from plain views and text, with no image file. Screen readers hear one sentence: "Example: brake pads listed at 35 dollars, your offer 30 dollars".
   *See it:* it shows on the welcome screen in step 4.
4. **Rebuild the welcome screen** (`src/app/welcome.tsx`) inside `ForceDarkColors`:
   - **Background and logo:** charcoal background, and the logo in its white "on dark" form.
   - **Headline:** "Every part. Every corner of Zim.", with "Zim." in orange.
   - **Middle:** the price tags, then three short lines with coloured dots in place of the old LOCAL / IMPORT / REQUEST stamps:
     - "Sellers across Zimbabwe, prices in US$"
     - "Imports from Dubai and China"
     - "Can't find it? Post it, name your price"
   - **City picker:** "Where are you?" with today's scrolling city chips (all six cities, swipe for more).
   - **Buttons:** an orange "Find a part" (the existing orange `secondary` button), then an outlined "I want to sell parts".
   - **Status bar:** white icons on this screen.
   - **Small phones:** it still scrolls, so nothing is cut off.
   - *See it:* the web preview at 390×844 and at 360×640.
5. **New app icon** (option chosen from the "App icon options" artboard; my pick is **1 · Charcoal**: orange "Pa" and wrench on charcoal).
   - Draw it once as an SVG in the same script (renamed `scripts/make-brand-images.mts`). The script makes every picture:
     - `icon-v3.png`: 1024×1024, solid charcoal, no see-through areas, as iPhone requires.
     - `android-icon-foreground-v3.png`: the logo inside Android's safe middle area, on a see-through background.
     - `android-icon-monochrome-v3.png`: a one-colour version for Android's themed icons.
     - `favicon-v3.png`: the website's tab icon.
   - In `app.json`, point `icon`, the Android adaptive icon and the web favicon at the new files. Android's icon background becomes `#211D18`, the last of the old teal.
   - *See it:* open each PNG, and check `npx expo config --type public`. On the website, the browser tab shows the new icon.
6. **Check every way in and out.**
   - "Find a part" still goes to Home, and "I want to sell parts" still goes to the Sell view.
   - Choosing a city still saves it.
   - The screen still shows only once.
   - *See it:* in the web preview, clear the saved data and click through both buttons.

## Files

- `assets/images/splash-icon-v3.png`, `icon-v3.png`, `android-icon-foreground-v3.png`, `android-icon-monochrome-v3.png`, `favicon-v3.png` (new) and `scripts/make-brand-images.mts` (new)
- `app.json` (splash, icon, Android icon background, favicon)
- `src/theme.ts` (`ForceDarkColors`)
- `src/components/price-tag-hero.tsx` (new)
- `src/app/welcome.tsx` (rebuilt)
- `src/app/_layout.tsx`, only if the status bar can't be set from the welcome screen itself

## Checks

| Check | How | Expected |
|---|---|---|
| Project checks | `npm run typecheck`, `npm run lint`, `npx expo-doctor`, `npx expo export --platform all` | All pass |
| Splash picture | Open `splash-icon-v3.png` | Orange "Pa" and wrench, white "Garaji", see-through background |
| Splash settings | `npx expo config --type public` | Splash `backgroundColor` is `#211D18`, image is `splash-icon-v3.png` |
| Welcome look | Web preview at 390×844, screenshot | Matches mockup B with C's tags; nothing overlaps |
| Small phone | Web preview at 360×640 | Everything reachable by scrolling; buttons at least 44 tall |
| Dark mode | Turn dark mode on, then open the welcome screen | Looks the same (it's always charcoal) |
| Buttons | Click "Find a part" / "I want to sell parts" | Home / Sell view, and the welcome screen doesn't come back |
| City | Tap "Bulawayo", finish, open Profile | City is Bulawayo |
| Icons | Open each new PNG; `npx expo config --type public` | Charcoal icon, no teal left anywhere in `app.json`; iPhone icon has no see-through areas |
| Screen reader | Read the labels in the page tree | Buttons and chips named; the tags read as one sentence |
| Phone (you) | Expo Go, open `exp://…/--/welcome` | Welcome looks like the mockup on your phone |

The new splash and app icon only show in a real installed build. Expo Go uses its own icon and loading screen, so on your phone you'll see the new welcome screen but not those yet. I'll check them from the pictures and the settings. The website's tab icon does change.

## What could break

- **Riskiest step:** the dark-colours wrapper in `src/theme.ts`. A mistake there could change colours on every screen. The check: only the welcome screen is wrapped, and Home and Settings must look exactly as they do today in both modes.
- **Splash:** the new splash picture must have a see-through background. Otherwise a box shows around the logo.
- **Icon:** the icon must have no see-through areas, or the App Store rejects it. On Android, a logo outside the safe middle area gets cut off by round icon masks.

## Not doing

- **New steps:** no sign-in, no "pick your car", no extra slides.
- **Animations:** none. The tags don't drop in or move.
- **Copy:** no wording changes outside the welcome screen.

## Questions

1. **App icon:** answered. The icon changes too (2026-12-09). The owner picked **1 · Charcoal**.

## Changes from the plan

- The pictures are drawn with `@resvg/resvg-js`, added as a dev-only package. The Mac has no image tool, and this keeps `scripts/make-brand-images.mts` repeatable from the font in `node_modules`.
- Steps 1 and 5 were built together in one commit, because one script makes every picture.
- The wrench in the pictures is filled, not just an outline: at icon size an outline was too thin to read.
- The iPhone icon is written as a PNG with no transparency channel at all. The renderer always adds one, even when every pixel is solid, and the App Store can reject that.
- The welcome screen uses today's orange button (`secondary`) for "Find a part". The plan said orange; there was no new button style to make.
- The prices and headline use Archivo ExtraBold, not Archivo Black: the theme keeps Archivo Black for the wordmark alone.
- `chip-select.tsx` gained a taller invisible tap area (35 → 45 points). The chips looked fine, but they were below the 44-point minimum. Every screen with city chips benefits; nothing looks different.

## Verification (2026-12-09)

| Check | Result |
|---|---|
| Project checks | Typecheck and lint pass; `expo-doctor` 20/20; `expo export --platform all` builds |
| Splash picture | Orange "Pa" and wrench, white "Garaji", see-through; checked on a charcoal background |
| Splash settings | `expo config`: splash `#211D18`, `splash-icon-v3.png` |
| Icons | `icon-v3.png` solid charcoal, PNG colour type 2 (no alpha); Android foreground inside the safe middle; monochrome white; favicon made; no `#0E7C7B` left in `app.json` |
| Welcome look | Web preview 390×844 matches mockup B with C's tags |
| Small phone | 360×640: scrolls to both buttons; buttons 50+ tall, chip tap areas 45 |
| Dark mode | Dark setting: welcome looks the same; Home in dark and light unchanged |
| Buttons | "I want to sell parts" → `/post`; "Find a part" → Home; after a reload the welcome screen doesn't return (`onboarded: true`) |
| City | Tapping Bulawayo saved `city: Bulawayo` to the profile |
| Screen reader | Headline is a header; tags read "Example: brake pads listed at 35 dollars, your offer 30 dollars"; chips and buttons named |
| Phone | Owner to check in Expo Go: `exp://…/--/welcome` |

## Codex review

**Round 1 (2026-12-09):** `VERDICT: PASS`, no findings. The brief asked it to look at the diff for data safety, the dark-colours wrapper leaking into other screens, the welcome screen's navigation and saved settings, the generated images and `app.json`, the script, and accessibility.

## Ideas for later

- A short, gentle entrance for the price tags, skipped when the phone asks for reduced motion.
