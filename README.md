# Signal Down

Website for **Signal Down**, a monthly drum and bass classics mix series by Decoy.

Next.js static export, hosted free on GitHub Pages. MP3s live on Cloudflare R2, not in this repo.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

To preview episodes dated in the future: `SHOW_FUTURE=1 npm run dev` (PowerShell: `$env:SHOW_FUTURE=1; npm run dev`).

`npm run build` writes the finished site to `out/`, and `npm start` serves that folder.

## Formatting and linting

Prettier formats the code and ESLint (with the Next.js rules) checks it. House style, shared with frozenairmusic.github.io: single quotes, braces on every `if`/`else`/loop, a blank line before every `return`, at most one empty line in a row, and no `any` types.

```bash
npm run format       # fix formatting in every file
npm run lint:fix     # fix what ESLint can fix by itself
npm run check        # what the pull request check runs: formatting, lint, type check
```

Every pull request runs `.github/workflows/deploy.yml` up to the build: formatting, lint, type check, then a full build. To stop a pull request being merged until those pass, go to **Settings → Rules → Rulesets** for `master`, turn on **Require status checks to pass**, and pick the **checks** and **build** jobs. They show up in the list after the workflow has run once.

Dependabot (`.github/dependabot.yml`) opens update pull requests once a month for npm packages and GitHub Actions. Merge them when the checks are green.

## Episodes come from Cloudflare R2

Episodes are not in this repo. Each one has an ID like `SIGNAL_DOWN_001` and a folder of that name in the Cloudflare R2 bucket, holding lowercase files (`SIGNAL_DOWN_001/` with `manifest.json`, `signal_down_001.mp3`, `signal_down_001.tracklist.txt` and `shorts/`). The folder's `manifest.json` holds its title, date and player settings, and a `manifest.json` at the top of the bucket lists the IDs. The site reads them when it builds.

**[docs/cloudflare-r2-setup.md](docs/cloudflare-r2-setup.md)** is the step-by-step guide: setting up the bucket, the folder layout, the manifest and tracklist formats, uploading, and releasing an episode.

- `MEDIA_URL` is the bucket address (e.g. `https://media.signal-down.com`). Set it as a repository variable on GitHub for the deploy, or in your terminal locally.
- Without `MEDIA_URL`, the site uses the sample copy in `public/media/`, which has the same layout as the bucket.
- An episode dated in the future stays hidden until its date, and the site rebuilds every day at 05:15 UTC, so it goes live by itself.

## The player

`components/AudioPlayer.tsx` is a small client component around `<audio>`. It streams the MP3 straight from R2, highlights the current track, seeks when you click a timestamp, copies a "share this moment" link (`?t=seconds`), and sets the Media Session so lock-screen and headphone controls show the mix and current track.

## The podcast feed

`/feed.xml` is generated at build time (`app/feed.xml/route.ts`). It only lists episodes with `download: true`, so it stays empty until you are happy with the licensing side. Swap `public/cover.svg` for a 3000×3000 JPG or PNG and point `podcastCover` at it in `site.config.ts` before submitting the feed to Apple Podcasts or Spotify.

## Settings

Name, description, contact emails and social links are in `site.config.ts`. Empty links are hidden. Colours and fonts are at the top of `app/globals.css` and `app/layout.tsx`. The About page text is `content/about.md`.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` (**Checks and deploy**) runs three jobs in a row: **checks** (formatting, lint, type check), **build**, and **deploy**. Each job only starts if the previous one passed, so a broken change is never published. It deploys on every push to `master`, every morning at 05:15 UTC, and on demand from the Actions tab. Pull requests run checks and build but never deploy.

One-time setup:

1. In the repo on GitHub, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `master`. The site appears at `https://decoybreaks.github.io/signal-down/` (the workflow handles the sub-path). First time? [docs/github-setup.md](docs/github-setup.md) walks through the first push and sign-in.
3. For the custom domain `signal-down.com` (DNS records, HTTPS, email forwarding), follow **[docs/domain-setup.md](docs/domain-setup.md)**.

No CNAME file is needed: with Actions deploys the domain is stored in the Pages settings. The next build picks up the new domain for the feed and share links automatically.

## Audio on Cloudflare R2

See [docs/cloudflare-r2-setup.md](docs/cloudflare-r2-setup.md).
