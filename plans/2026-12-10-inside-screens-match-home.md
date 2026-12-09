# Inside screens match Home

## Goal

Every screen inside the app looks like it belongs with Home and the opening screen: the same orange main button, rounded filled text boxes in white cards, a round back button, bold titles, empty screens that point to a next step, and grey outlines instead of spinners while lists load. It works in light and dark.

## Feature

The owner's premium check on 2026-12-09 found the app has "two looks". The approved mockups are the row "Inside screens — everything matches Home" on the design canvas (https://claude.ai/artifact/DfV6avZKRJmdML2eZMu6Xt): Post (light and dark), Sign in, Activity empty, Browse loading, Settings.

Done when every screen listed under Files matches those mockups in light and dark, and nothing that worked before stops working.

## Steps

1. **Shared look.** Change the shared pieces so every screen that uses them updates at once:
   - `Button`: "primary" becomes orange with dark text, 56 tall, rounder.
   - `ScreenHeader`: round 44 back button on a card with a soft shadow, and a big bold title.
   - `ChipSelect`: wraps onto more rows instead of being cut off at the edge; pill shape.
   - `SegmentedControl`: a soft pill switch.
   - New pieces in `src/components/form.tsx`: `FormCard` (a white rounded group), `formStyles` (label, filled text box, hint), and `BottomBar` (pins the main button at the bottom).
   - Check: typecheck and lint pass; Sign in, Post and Settings show the new button, header and chips.
2. **Small forms.** My vehicle, Edit details, Sign in and Forgot password: fields in cards, filled text boxes, main button pinned at the bottom. Check: each screen looks like the Sign in mockup, and saving still works.
3. **Big forms.** Post (Request, Sell and Open requests tabs), List a part and Become a supplier. Same treatment. Check: each screen looks like the Post mockup, and posting still works.
4. **Empty screens.** New `EmptyState` component (small drawing, title, one line, optional action button). Used on Activity (chats, requests, offers, deals, alerts), Browse, Saved parts, My listings, Post's Open requests and a request's "No offers yet". Check: each empty list shows the drawing and a next step.
5. **Loading outlines.** New `Skeleton` pieces (a listing card outline and a list row outline). They replace the full-screen spinners on Browse, Saved parts, My listings, chats, offers, notifications and deal history. Small spinners inside buttons stay. Check: a list that is loading shows grey outlines.
6. **One price tag.** Listing cards use the orange `PriceTag` in every size, instead of the plain "$45" pill. Check: Browse and Saved parts cards show the tag.
7. **Settings tidied.** Grouped cards, orange switches, the "Part photos: Unsplash" row removed, and reset as a quiet button at the bottom. Check: it matches the Settings mockup, and the switches still work.
8. **Light and dark pass.** Go through every changed screen in both modes at phone size. Fix anything unreadable.

## Files

- `src/components/button.tsx`, `screen-header.tsx`, `page-header.tsx`, `chip-select.tsx`, `segmented-control.tsx`, `listing-card.tsx`
- New: `src/components/form.tsx`, `src/components/empty-state.tsx`, `src/components/skeleton.tsx`
- `src/app/my-vehicle.tsx`, `edit-profile.tsx`, `sign-in.tsx`, `forgot-password.tsx`, `post.tsx`, `list-part.tsx`, `become-supplier.tsx`, `settings.tsx`, `browse.tsx`, `saved-parts.tsx`, `my-listings.tsx`, `request/[id].tsx`
- `src/components/chats-list.tsx`, `my-offers-list.tsx`, `my-requests-list.tsx`, `notifications-list.tsx`, `deal-history-list.tsx`

## Checks

- `npm run typecheck`, `npm run lint`, `npx expo-doctor`, `npx expo export --platform all` all pass.
- In the browser at phone size (390×844), in light and dark: Sign in, Post (all three tabs), List a part, Become a supplier, My vehicle, Edit details, Forgot password, Settings, Browse, Activity (each tab) and Saved parts match the mockups. No text is cut off, and every button is at least 44 tall.
- Browse with a slowed connection shows grey card outlines, then cards with orange price tags.
- Phone (owner, Expo Go): post a request, save a vehicle, sign in and change a setting. Each still works, and the keyboard doesn't cover the pinned button.

## What could break

- **The pinned bottom button and the keyboard.** On Android the keyboard could cover it, or the form could lose its last field behind it. Each form keeps its keyboard-avoiding wrapper, and the scroll area gets bottom padding equal to the bar.
- **The `Button` "primary" change reaches every screen that uses it:** listing page, request page, rate sheet, sidebar, filter sheet and location picker. Each of those is checked in step 8 so two orange buttons never sit side by side.

## Not doing

- The −5/+5 price stepper and the yellow car plate on the Post screen. The mockup showed them, but Post keeps its own budget and vehicle fields (same content, new look). Joining them to Home's stepper and saved car is a separate change.
- New features: no Help screen, no new settings.
- The map, Home's request sheet, the opening screen, chat bubbles and the listing and request detail pages, apart from what the shared Button and header change.
- Motion beyond what exists (press shrink, sheet slide).

## Questions

None. The owner approved the mockups ("plan and build").

## Changes from the plan

- Post keeps its Request / Sell / Open requests tabs as orange-underlined tabs (the same as Activity), not the pill switch drawn in the mockup. They already match the brand, and the pill switch is used for choices inside a form.
- The pinned bar sits below the scroll area inside the same keyboard-avoiding wrapper, so the list simply ends above it; no extra bottom padding was needed.
- The React Native patch (0.88.1 → 0.88.2) was updated because expo-doctor started flagging it during this build. It is a new release, not something this branch caused.
- Browse's header got the round back button and a filled white search box too. Without them it was the one inside screen still using the old outlined look.

## Verification

- `npm run typecheck`: pass. `npm run lint`: 0 warnings, 0 errors. `npx expo-doctor`: 20/20 after the React Native patch. `npx expo export --platform all`: pass. Map page check: light and dark pass.
- Browser at 390×844, light: Sign in, Edit details, Post (Request tab), List a part, Become a supplier, Activity (Chats empty), Browse (empty) and Settings match the mockups. Fields sit in white cards, the orange button is pinned at the bottom, chips wrap.
- Browser at 390×844, dark: Activity, Post, Settings and Browse checked. Cards, fields, chips and the empty-screen drawing all stay readable, and the orange button keeps its dark label.
- Settings switches are orange with a white knob on web as well (a web-only prop was needed for the knob).
- Other screens with an orange button (request page, listing page, rate sheet, filter sheet, location picker): each pairs it with a text link or an outlined button, so no two orange buttons sit side by side.
- Not checked here: the grey loading outlines (the local data loads too fast to see them; checked by reading the code) and small cards with real listings, because the database has no listings right now. The keyboard against the pinned button needs the owner's phone (Expo Go).

## Codex review

- Round 1: FINDINGS(1).
  1. MINOR, `segmented-control.tsx`: the pill-switch options were 40 tall, under the 44 minimum. **Fixed**: raised to 44.
- Round 2: PASS.
