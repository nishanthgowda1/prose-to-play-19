# Speak your scene

Add a microphone button to the studio's "Describe your scene" box. Tap it, speak, and your words appear in the box as you talk.

## What you will see
- A mic button inside the scene text box.
- Tap it and allow microphone access the first time. The button turns red and pulses while it listens.
- Your words appear live in the box. Tap again, or stop talking, to finish.
- Spoken text is added after anything already typed, so you can mix typing and speaking.
- Works in Chrome, Edge and Safari (Android, iPhone, Mac, Windows). In browsers that don't support it (for example Firefox), the button is hidden.
- Free: it uses the speech recognition built into the browser, so no credits are spent.
- Friendly messages appear if microphone access is blocked or nothing is heard.

## Technical details
- New `src/components/MicButton.tsx` using the browser `SpeechRecognition` / `webkitSpeechRecognition` API (interim results, language from the browser's language setting), detected after hydration so pages that load on the server don't break.
- Wire it into the idea textarea in `src/routes/studio.tsx`, appending final transcripts to `idea`; disabled while rendering.
