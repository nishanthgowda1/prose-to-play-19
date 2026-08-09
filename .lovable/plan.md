# Text to Animation — Minimal Demo

A single-page site where you type a line of text, the AI turns it into a rich cinematic video prompt, and a short animated clip is generated and played right on the page.

## Cheapest possible setup

- Cheapest video model available (Veo 3.1 Lite)
- Shortest clip: 4 seconds, 720p
- One clip per click, never automatic — the button is the only trigger
- No database, no storage, no accounts (keeps it free of extra setup)
- The clip is returned straight to the browser and played there. It is not saved, so refreshing loses it — download button provided.

Rough cost: one short clip per generation. Prompt expansion is a tiny text call, effectively negligible.

## The page

Single page at `/`:

1. Text box: "Describe your scene" + example chips (e.g. two warriors sparring in a bamboo forest)
2. "Generate animation" button
3. Shows the expanded cinematic prompt as soon as it is ready (editable before generating, so you can tweak instead of regenerating)
4. Progress state while the clip renders (~1–3 min) with a friendly status line
5. Video player with replay + download when done
6. Clear error messages for rate limits, out of credits, or blocked prompts

Visual direction: dark cinematic studio look, one warm accent color, large display type — not a generic form page.

## Technical notes

- `src/lib/video.functions.ts` — two server functions:
  - `expandPrompt`: text → detailed video prompt via `google/gemini-3.6-flash` (streamed server-side, structured output)
  - `startVideo`: POST to `https://ai.gateway.lovable.dev/v1/videos` with `google/veo-3.1-lite`, `seconds: "4"`, `size: "1280x720"`; returns the job id
  - `pollVideo`: GET the job; when completed, fetch `/content` and return the MP4 as a base64 data URL to the client
- Client polls every 6s via TanStack Query until completed/failed
- `LOVABLE_API_KEY` read inside handlers only; never exposed to the browser
- Terminal errors (400/402) surfaced verbatim; no auto-retry loops
- Route `head()` with a proper title and description

## Not included (can add later)

- Saving past generations (needs Cloud database + storage)
- Longer/HD clips, image-to-video, multi-scene stitching
