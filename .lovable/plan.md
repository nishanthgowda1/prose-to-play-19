# Longer videos in one click

The video engine makes at most 8 seconds per clip. To get longer videos, the studio will render several segments back to back and join them into one video automatically.

## What you will see
- A new length option in the studio: 4, 6, 8 seconds (as today) plus **16, 24 and 32 seconds**.
- The credit cost updates to match (for example 16 seconds = two 8-second segments' worth of credits).
- While rendering, progress shows "Segment 2 of 3".
- Each segment continues from the last frame of the previous one, so the scene flows.
- When all segments finish, they are joined into one MP4 that plays in the studio, saves to your vault and history, and can be downloaded.
- If a segment fails, credits for the unfinished segments are returned and the finished segments are still saved.

## Technical details
- `studio-constants.ts`: add long durations (16/24/32) mapped to N x 8s segments; 720p only for long modes.
- `studio.tsx`: loop render -> poll -> `finalFrame` -> upload frame -> next segment with the continuation prompt; reserve full credits up front, refund unused segments on failure/stop.
- Reuse `stitch-video.ts` (in-browser joining, no extra AI charges) and the existing stitched-save flow for history.
- Add a test for the long-duration cost rule.
