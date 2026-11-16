# Storyboard, trimmer, finish alerts and install as an app

## 1. Storyboard mode
- A new **Storyboard** page (in the menu next to Studio).
- Write 2 to 5 scenes, one line each. Add, remove and reorder them.
- One set of style, camera, mood and framing choices applies to every scene, so the film looks consistent.
- Option "Flow scenes together": each scene starts from the last frame of the one before it.
- Each scene renders one after another (4, 6 or 8 seconds each, 720p). Progress shows "Scene 2 of 4".
- When all scenes are done they're joined into one video that plays, saves to your vault and history, and downloads.
- Cost is the total of all scenes, shown before you start. If a scene fails, unused credits come back and the finished scenes are still joined.

## 2. Simple trimmer
- On each clip's project page, a **Trim** button opens a strip with start and end handles and a preview.
- Save the trimmed version as a new clip in your vault (the original is kept), or just download it.
- Runs on your device: free, no credits used.

## 3. Render finished alert
- When a render or storyboard finishes, you get a notification on your device (after allowing notifications once), a short sound, and the browser tab title changes to "Ready".
- An on/off switch for alerts in Settings.
- Note: the Monolith page has to stay open in a tab, which can be in the background. Fully closed-app alerts would need extra setup later.

## 4. Install as an app
- Add Monolith to the home screen on Android and iPhone, or install it on Windows and Mac from Chrome or Edge.
- It opens full screen with its own Monolith icon (red on black).
- An "Install app" button in the menu where the browser supports it. On iPhone, a short "Share → Add to Home Screen" tip appears instead.
- No offline mode (the app still needs internet to make videos).

## Technical details
- `src/routes/storyboard.tsx`: reuses `startVideo`/`pollVideo`, `finalFrame`, `uploadStartingFrame`, `consumeCredits`/`refundCredits`, `stitchVideos`, `createHistoryEntry`/`completeHistoryEntry`. Shared segment loop extracted from the studio's long-video code into `src/lib/segment-render.ts` so both use one implementation.
- Trimmer: `src/components/TrimClip.tsx` using dynamically imported Mediabunny `Conversion` with `trim: { start, end }`; saved via `saveCloudClip` with cost 0.
- Alerts: `src/lib/notify.ts` (Notification API + short audio + document.title), preference in localStorage, read after hydration.
- Install: `public/manifest.webmanifest`, generated 192/512 icons and apple-touch-icon, head links in `__root.tsx`, `beforeinstallprompt` button. No service worker.
- Tests: storyboard total cost = sum of scenes; trim range validation (end > start, within clip length).
- `roadmap.md` updated with the four tasks.
