<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Starting frames use temporary JPEGs in the existing private clips bucket under each user's frames prefix; server validation and RLS prevent cross-account access.
- Clip continuation uses the final frame as an image-to-video input and saves the next segment separately, preserving the low-cost video model and the original clip.
- Video submissions and downloads use the AI Gateway SDK; keep generated model declarations and server-only inference boundaries.
- Assemble saved clip exports in the browser using dynamically imported Mediabunny and freshly authorized clip links; remux compatible packets and normalize differing video configurations locally to avoid inference charges and preserve original clips.
- Save stitched exports through the existing private completed-clip flow with ordered segment prompts and zero credit cost; reuse account history rather than a separate export store.
- Multi-scene storyboard renders run sequentially in the browser and are joined locally with Mediabunny; trims also run on-device and save as new zero-cost clips — avoids extra inference charges.
- Use Zod's Standard Schema support directly for route search validation; the legacy adapter requires the vulnerable previous major version.
- Keep security overrides for transitive dependencies until upstream minimum versions include the patches, to prevent vulnerable lockfile resolutions.
- Credit refunds must consume actual unused reservations; only server-confirmed failures refund assigned jobs, preventing duplicate refunds and free generations.
- Register AI job ownership server-side and require authenticated owner reads before polling or downloading; private video IDs are not authorization.
- Prompt expansion requires sign-in and a durable per-account request limit to bound paid inference abuse.
- Scene 01 keeps reference images in browser memory and submits only the selected starting frame through the existing private upload flow, because the current video model accepts one image.
