# Text To Scene

i want to develop a text to animation where whn i give a text it should be converted to prompt and genrate video can u do it using free sources?

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://prose-to-play-19.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e6afa26e-c701-4ef6-96a2-6baf2924b7bd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Continuous Integration

Every push and pull request to `main` runs the workflow in `.github/workflows/ci.yml`, which installs dependencies, builds the app, runs type checks, and lints the code.

**Note on publishing**: Lovable backend changes (database migrations and server functions) deploy automatically, but frontend changes still need to be published from the Lovable editor using the **Publish** / **Update** button. This CI workflow does not auto-publish to the Lovable-hosted URL because Lovable does not expose a public publish API for GitHub Actions. If you want fully automatic deploys on every push, you can deploy the production build to an external host such as Cloudflare Pages, Vercel, or Netlify.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
