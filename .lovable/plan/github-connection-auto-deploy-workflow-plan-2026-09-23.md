# GitHub Connection + Auto-Deploy Workflow Plan

## Current State

- The project is **not connected to a public GitHub repository**. `git remote -v` shows only Lovable's internal Git storage (`git.private.lovable-gcp.code.storage`) and an S3 mirror.
- No `.github/workflows` directory exists yet.
- Latest commit in this checkout: `bb97c93 Refunded credits on render failure`.

## Goal

1. Connect the project to the user's chosen GitHub repository.
2. Add a GitHub Actions workflow so pushes to `main` trigger build/test checks and, where possible, auto-publish.

## Important Platform Constraint

Lovable's two-way Git sync keeps code in sync between Lovable and GitHub, and backend changes (database migrations, edge functions, server logic) deploy automatically. However, **frontend changes still require clicking Publish/Update in Lovable** to go live at the Lovable URL. There is no standard public Lovable API endpoint for a GitHub Actions workflow to trigger a frontend publish.

Because of that, "full auto-publish from GitHub" has two realistic implementations:

- **A (recommended):** CI workflow builds/tests every push; code syncs back to Lovable; the user still clicks Update in Lovable for frontend releases.
- **B:** Build the app in GitHub Actions and deploy the output to an external static/edge host (Cloudflare Pages, Vercel, Netlify) for a fully automatic public URL separate from Lovable hosting.

This plan covers A by default and leaves B as an optional follow-up.

## Steps

### 1. Connect GitHub repository (user action in Lovable editor)

- Open the project in the Lovable editor.
- Click the **Plus (+)** menu in chat input → **GitHub → Connect project**.
- Authorize the Lovable GitHub app.
- Select the GitHub account/organization.
- Click **Create Repository** (or choose existing if prompted).
- Wait for initial sync to complete.

The agent will then verify the new `origin` URL points to `github.com`.

### 2. Add GitHub Actions CI workflow

Create `.github/workflows/ci.yml` that runs on every push and pull request to `main`:

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest
      - run: bun install --frozen-lockfile
      - run: bun run build
      - run: bunx tsgo --noEmit -p tsconfig.json
      - run: bun run lint
```

### 3. Verify sync end-to-end

- Make a small, safe change in Lovable (for example, update a route title or README).
- Confirm the commit appears in the GitHub repository within a minute or two.
- Confirm the GitHub Actions run passes.

### 4. Optional: External auto-publish target

If the user wants pushes to go live without any Lovable UI step, add a second workflow that deploys the production build to an external host:

- **Cloudflare Pages:** use `cloudflare/wrangler-action` to publish the `dist/` output.
- **Vercel:** use `vercel/action-deploy`.
- **Netlify:** use `nwtgck/actions-netlify`.

This requires creating an account on the chosen host and adding its API token as a GitHub repository secret.

## Deliverables

- `.github/workflows/ci.yml`
- Documentation note in `README.md` (if it exists) or a short in-chat summary explaining the publish behavior.
- Verification that the GitHub remote is active and the first CI run passes.

## Out of Scope

- A magic workflow that bypasses Lovable's Publish/Update button for the Lovable-hosted URL — this is not supported by the platform.
- Configuring the external-host option unless the user explicitly chooses Option B.
