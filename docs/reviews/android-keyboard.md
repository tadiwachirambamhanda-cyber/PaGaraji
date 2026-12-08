# Codex review: fix/android-keyboard

Round 1 (keyboard fix): FINDINGS(3). Decided by the user on 2026-12-08.
1. MAJOR, the chat box could lift too far on Android. **Dismissed:** Expo's guide recommends this setting, and it only adds the space still covered by the keyboard. To check on an Android phone.
2. MAJOR, pop-up sheets may not make room on Android. **Dismissed for now, unproven:** the filter sheet fits and scrolls in a keyboard-sized space in a browser. To check on an Android phone.
3. MINOR, the seller's offer form lacks `keyboardShouldPersistTaps`. **Dismissed:** it is already set.

Round 2 (number plate fix only): PASS.
