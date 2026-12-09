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
