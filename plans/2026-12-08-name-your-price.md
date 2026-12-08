# Name your price: new Home and Offers screens

## Goal
A buyer opens PaGaraji, types the part they need, sets a price and asks sellers, all from Home. When offers come in, they compare big price cards and accept or counter.

## Feature
There is no PRD or feature list in this project. Source: the look picked on 2026-12-08, look 1 ("Name your price") plus the number plate from look 3. Mockups: https://claude.ai/artifact/Fr2wuAQx2ZYWhTfmhhSHtr

Done when: a signed-in buyer can post a request from Home without opening another screen, and accept an offer from the new cards, on a real phone in light and dark mode.

## Steps
1. **Look basics.** Add the Archivo and Barlow Semi Condensed fonts, the plate yellow and the new neutral colours for light and dark. Build a `NumberPlate` component that shows the saved car ("HILUX 2018"), or "Add your car" when there is none.
2. **Browse screen.** Move today's search, categories, filters, sort, listing grid, recent searches, city picker and "Can't connect" message from Home to a new `/browse` screen, working as they do now.
3. **New Home.** Full-height map with the menu, logo and notifications on top, and the request sheet below: part name, number plate, price with -5 and +5 (or type it), "Ask sellers", "Add photos or details" and "Browse parts". The sheet stays usable with the keyboard open and on small phones.
4. **Posting from Home.** "Ask sellers" uses the existing `createRequest`, then opens the new request. Signed-out people are asked to sign in and keep what they typed. "Add photos or details" opens the existing Post screen with the part, car and price filled in.
5. **Offers screen.** Restyle the buyer's view of `request/[id]`: orange header with the number of offers, the part, the plate and the buyer's price, then price cards with "Accept $45" and "Counter". Keep every existing state: no offers yet, countered, declined, withdrawn, matched, completed and cancelled.
6. **Selling stays easy to reach.** The + button leaves Home, so add "Sell a part" and "Open requests" to the side menu. Sellers opening someone else's request see today's layout.
7. **Check it all.** Run the checks below, then /codex-review and /pr.

## Files
- New: `src/app/browse.tsx`, `src/components/number-plate.tsx`, `src/components/request-sheet.tsx`, `src/components/offer-card.tsx`
- Change: `src/app/(tabs)/index.tsx`, `src/app/request/[id].tsx`, `src/app/post.tsx`, `src/app/_layout.tsx`, `src/components/home-map.tsx`, `src/components/app-sidebar.tsx`, `src/theme.ts`, `package.json`, `package-lock.json`
- No database changes.

## Decisions made in this plan
- **Price is optional**, as it is today. Left empty, the request is open to any price.
- **"Similar parts" prices** show only when there are enough finished deals in a chosen category. Home has no category picker, so for now they stay on the Post screen. No made-up numbers.
- **Exact location is not sent from Home.** Buyers can still add it on the Post screen.
- **Offer cards show only real data**: price, name, rating or Verified, reply speed and the seller's message. Distance and condition in the mockup are not stored on offers.

## Checks
- `npm run typecheck`, `npm run lint`, `npx expo-doctor` and `npx expo export --platform all --output-dir dist` all pass.
- Signed in: type "Front brake pads", set $45, tap "Ask sellers". The new request opens showing $45, and it is listed once under Activity.
- Signed out: the same steps ask for sign-in. After signing in, the part and price are still on Home.
- Leave the price empty and post. The request shows no price and accepts offers.
- Leave the part empty and tap "Ask sellers". A message asks for a part name and nothing is posted.
- With no car saved, the plate says "Add your car". Save a Hilux 2018 and Home shows "HILUX 2018".
- A second test account sends an offer. The card appears without refreshing; Counter and Accept both work, and Accept opens the chat.
- Browse: search, category, filter, sort and pull to refresh work. With the database unreachable, "Can't connect right now" shows.
- On a 375 x 667 screen, every field and "Ask sellers" can be reached with the keyboard open.
- Home and Offers are readable in light and dark mode, with text contrast of at least 4.5:1.
- All test requests, offers and accounts are deleted afterwards, with the user's OK.

## What could break
Step 3 is the riskiest: a map, a sheet and the keyboard share one screen, and the map only shows on a real phone, so the user needs to test it there. Moving browsing off Home could also break search, filters or the outage message.

## Not doing
- Restyling other screens (Activity, chat, listing, settings, sign-in). They keep today's look until Home and Offers are approved, so the app will look mixed for a short while.
- New logo or app icon.
- Real registration numbers on the plate: it shows the car's model and year.
- Payments, new notifications or database changes.

## Questions
None open. The decisions above can be changed before /build.

## Changes from the plan
- The new fonts and colours apply to the whole app at once, because they live in one shared file. Only Home and Offers get new layouts. This replaces the first "Not doing" line and avoids a mixed-looking app (agreed with the user on 2026-12-08).
- Big Shoulders, the old heading font, is removed.
- `createRequest` now gives back the new request's id, so Home can open it (`src/lib/request-actions.ts`, `src/store/my-requests.ts`).
- The welcome screen's "Start browsing" button says "Find a part", because Home is no longer the browsing screen.
- The striped tape under the old Home header is removed, since nothing uses it now.
- The tab bar takes the card colour, so it joins up with the new Home sheet.

## Ideas for later
- On Android, Post, chat and the other forms can sit under the keyboard: Expo's current guide says the keyboard setting must be on for Android too, and those screens only set it for iPhone.
- Prices with cents show as "$52.5" instead of "$52.50" across the app.

## Verification
Run on 2026-12-08 in a browser with faked server answers, so nothing was written to the live database and there is no test data to delete.
- typecheck, lint, expo-doctor (20/20) and export for all platforms: pass.
- Post "Front brake pads" at $45 signed in: opens the new request showing $45, listed once, even with a double tap. Pass.
- Signed out: asks for sign-in, and the part and price are still there after coming back. Pass.
- Empty price posts with no price. Empty part name shows a message and posts nothing. Pass.
- Plate: "Add your car", then "HILUX 2018" after saving. Pass.
- Offers: open, countered, declined, withdrawn and matched all show. Counter sends, Accept opens the chat. Pass. Completed and cancelled requests were not opened.
- Browse: search, category, sort and "Can't connect right now" (after about 7 seconds of retries) work; the filter sheet opens. Pass. Pull to refresh and applying a filter were not tried.
- 375 x 667, with the height cut to what a keyboard leaves: every field and button fits. Pass.
- Light and dark text colours measured at 4.5:1 or more, except hint text on photo-grey in light mode, where no hint text is used.
- **Still to check on a real phone:** the map and its pins, the real keyboard, and a real offer arriving live from a second account.

## Codex review
Round 1: VERDICT: PASS. No findings.
