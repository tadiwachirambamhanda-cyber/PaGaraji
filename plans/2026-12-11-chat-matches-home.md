# Chat matches Home

## Goal

The chat screen looks like the rest of the app: round buttons, a round avatar, small white buttons for "View request" and rating, rounder message bubbles, and a white typing bar pinned at the bottom. A new chat shows the shared empty screen.

## Feature

Design follow-up to PR 15 and PR 16. Mockups: https://claude.ai/artifact/DfV6avZKRJmdML2eZMu6Xt, the row "Chat — matches Home" (ChatLight, ChatDark, ChatEmpty).

Done check: the chat screen at 390×844 matches the mockups in light and dark, and sending a message still works the same way.

## Steps

1. **Header:** a round white back button (44, shadow), the other person's initials in a round 44 avatar (ink background), name plus muted "About: …" line, and a round green WhatsApp button (shown only where it is shown today). The bottom border goes.
2. **Request and rating:** "View request →" (orange text) and the rate prompt or "You rated X n/5" become small white rounded buttons in one row that wraps, each at least 44 tall to tap. The same conditions as today decide when each shows.
3. **Messages:** your bubbles are ink with background-coloured text, theirs are white cards; radius 20 with a 6 corner on the speaker's side. A "Today" style day label appears above the first message of each day. Time stays under each bubble.
4. **Typing bar:** card background with a thin top line (the same look as `BottomBar`), a rounded field with no border, and a round orange send button with an ink arrow. Same `send()` code.
5. **Loading and empty:** grey message outlines replace the spinner while messages load; "Say hello to X" uses `EmptyState` with the chat icon and the hint "Ask about availability, price or where to collect."
6. Light and dark pass, then all checks.

## Files

- `src/app/chat/[id].tsx` (changed)
- `src/components/skeleton.tsx` only if no existing outline fits (expected: reuse `RowListSkeleton`)

## Checks

- `npm run typecheck`, `npm run lint`, `npx expo-doctor`, `npx expo export --platform all`, the map page check: all pass.
- In the browser at 390×844, a chat with messages matches ChatLight in light and ChatDark in dark.
- A chat with no messages shows "Say hello to …" with the shared empty drawing.
- Typing a message and tapping send clears the box and the message appears (needs a signed-in account: checked on the owner's phone if it cannot be done here).
- "View request" opens the request; the rating button opens the rating sheet.

## What could break

- The keyboard: the screen still uses `KeyboardAvoidingView`; the typing bar must stay above the keyboard on Android and iPhone.
- The live-location panel sits between the header and the messages: it must still show and not be squashed by the new button row.

## Not doing

- The live-location panel's own look.
- The chats list (Activity tab), which PR 15 already restyled.
- New data such as "online", read ticks or the deal price in the header (the conversation has no such fields).
- Orange bubbles: the mockup uses ink for your own messages.

## Questions

None: the mockup was approved with "plan and build".

## Verification

- `npm run typecheck`: pass. `npm run lint`: 0 problems. `npx expo-doctor`: 20/20. `npx expo export --platform all`: pass. Map page check: light and dark pass.
- How it was seen: chats need a signed-in account and real messages, so a local copy of the page was switched to a pretend chat (one person, four messages across two days) for the screenshots and switched back before the commit. Nothing was written to the database.
- Light: round back button, round ink avatar, "View request →" and the rating as small white buttons (they wrap onto two lines when the name is long), "Yesterday" and "Today" labels, ink bubbles for your messages and white for theirs, white typing bar with the orange send button. Matches ChatLight.
- Dark: the same with dark cards and light bubbles for your messages. Matches ChatDark.
- No messages: the shared empty drawing with "Say hello to …" and the hint; "View request" hides when the chat has no request. Matches ChatEmpty.
- Not checked: sending a real message, the rating sheet, the live-location panel and the keyboard on a phone. They need a signed-in account and a real chat, so they are for the owner's phone. The send, rating and location code was not changed.

## Codex review

- Round 1: PASS, no findings.
