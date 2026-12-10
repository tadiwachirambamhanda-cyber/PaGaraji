# Detail pages match Home

## Goal

The listing page and the request page (as a seller sees it) look like the rest of the app: white rounded cards, small grey tags instead of rubber stamps, and the main buttons fixed at the bottom. Sellers name their offer with the same −5 / +5 buttons as Home.

## Feature

The owner approved the mockups ("Detail pages — listing and request match Home", https://claude.ai/artifact/DfV6avZKRJmdML2eZMu6Xt) and said "plan and build". Done when both pages match those mockups in light and dark.

## Steps

1. **`PriceStepper` component**: the −5 / big price / +5 row from Home's request sheet as a shared piece. The request sheet keeps its own copy for now. Result: typecheck passes.
2. **Listing page**:
   - The photo, round back/heart buttons and the big orange price tag stay.
   - Rubber stamps become grey tags (condition, Local/import, ready time, Sold).
   - The name, fit and tags go in a white card, with "Share on WhatsApp" as an orange-text link with an icon.
   - "About this part" and "Sold by" become white cards. The dashed dividers go.
   - The bottom bar matches the other pinned bars. "Delete listing" becomes a centred red link.
   - Result: seen in the browser with a sample listing.
3. **Request page, seller view**:
   - A summary card with a coloured status label (Open / Matched / Closed), the car as the yellow plate, the buyer's price big, notes, photos and the buyer's rating.
   - A "Your offer" card with the price stepper and the message field. "Send offer for $X" is pinned at the bottom.
   - After offering: an orange price tag with the status ("Waiting for the buyer", "Buyer countered $X" and so on). "Withdraw offer" is a red link.
   - Result: seen in the browser.
4. **Request page, loading and empty**:
   - A grey outline replaces the spinners while offers load.
   - The buyer's "No offers yet" uses the shared empty screen. It was in the last plan but was missed.
5. **Light and dark pass** on both pages, then all checks.

## Files

- New: `src/components/price-stepper.tsx`
- Changed: `src/app/listing/[id].tsx`, `src/app/request/[id].tsx`

## Checks

- `npm run typecheck`, `npm run lint`, `npx expo-doctor`, `npx expo export --platform all` pass.
- Browser at 390×844, light and dark:
  - A listing as a buyer and as its seller matches the mockups.
  - A request as a seller (before and after offering) matches the mockups.
  - Every button is at least 44 tall.
- The stepper: +5 and −5 change the price, −5 can't go below zero, and tapping the price lets you type it.
- Owner's phone: open a listing, send an offer on someone's request, and check that the keyboard doesn't cover "Send offer".

## What could break

- **Sending an offer.** The price now comes from the stepper, so a wrong value would send the wrong offer. The same `submit` function and the same price check stay, and the button label shows the exact amount.
- **The buyer's own request page** (orange top, offer cards) shares the file. Only its loading and empty states change.

## Not doing

- The buyer's own request page design (done in PR 5).
- Switching Home's request sheet to the shared stepper.
- New data such as "listed 2 days ago" or how many sellers offered. The app doesn't store these.
- Chat, the map and the photo viewer.

## Questions

None. The owner approved the mockups.

## Changes from the plan

- "Sold by" is hidden on your own listing: you are the seller, and the mockup didn't show it there.
- The empty "No offers yet" text stays as it was ("Sellers who can help will offer a price here."). I tried adding "You'll get a note when one does" and took it out, because the app may not send that note.

## Verification

- `npm run typecheck`: pass. `npm run lint`: 0 problems. `npx expo-doctor`: 20/20. `npx expo export --platform all`: pass. Map page check: light and dark pass.
- How it was checked: the database has no listings or requests, so a pretend listing and a pretend request were saved in the browser's own storage, never in the database. To see the buyer view of a listing, and the seller view of a request, I switched a local copy of the page over for the screenshot and undid it (`git checkout`) before committing. The pretend data was cleared afterwards.
- Listing, your own (light): photo, round buttons, orange tag over the edge, a card with title, fit, tags and location, an "About" card, a red "Delete listing" link, and "Edit" / "Mark as sold" pinned at the bottom. Matches the mockup.
- Listing, buyer (light and dark): the same, plus an orange "Share on WhatsApp" link and the "Sold by" card. Matches.
- Request, seller making an offer: a summary card (green "Open for offers", yellow plate, buyer's price $40, notes), then a "Your offer" card with the stepper and message box. "Send offer for $40" is pinned at the bottom. Tapping +5, +5, −5 changed it to $45 and the button read "Send offer for $45".
- Request, seller after offering (light and dark): an orange $45 tag, "Waiting for the buyer", the message in quotes, and a red "Withdraw offer" link.
- Request, buyer with no offers: the orange top (unchanged) and the shared "No offers yet" empty screen.
- Not checked: sending a real offer and the keyboard on a phone. Both need a signed-in account and real data, so they're for the owner's phone.

## Codex review

- Round 1: PASS, no findings.
