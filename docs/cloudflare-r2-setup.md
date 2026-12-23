# Hosting episode files on Cloudflare R2

This guide sets up a Cloudflare R2 bucket that holds every episode's MP3, tracklist and shorts. The website reads the manifests from the bucket when it builds, so releasing an episode means uploading its folder and adding one line to the top-level manifest. No code changes are needed.

R2's free tier covers 10 GB of storage, and downloads cost nothing. Cloudflare's menus change from time to time, so a button may be named slightly differently from what is written here.

## How the bucket is laid out

Each episode has an ID like `SIGNAL_DOWN_001`. Its folder is named exactly like the ID, in capitals. The files inside are lowercase and named after the ID: `SIGNAL_DOWN_001/signal_down_001.mp3`.

```
manifest.json                         <- which episodes exist, by ID
SIGNAL_DOWN_001/
  manifest.json                       <- this episode's title, date and settings
  signal_down_001.mp3                 <- the mix
  signal_down_001.tracklist.txt       <- tracklist with timestamps
  cover.jpg                           <- optional cover art
  shorts/
    short_01.mp4                      <- clips for Instagram, Facebook, TikTok, YouTube Shorts
    short_02.mp4
SIGNAL_DOWN_002/
  manifest.json
  signal_down_002.mp3
  signal_down_002.tracklist.txt
  shorts/
    short_01.mp4
```

Rules that keep it working:

- IDs use letters, digits and underscores only: `SIGNAL_DOWN_003`. The folder is the ID exactly as written. The number at the end becomes the episode number, and the page address becomes `/episodes/signal-down-003/`.
- Everything inside the folder is lowercase. The MP3 and tracklist are the ID in lowercase: `signal_down_003.mp3` and `signal_down_003.tracklist.txt`. The episode file is `manifest.json`, shorts go in `shorts/` (e.g. `short_01.mp4`), and a cover is e.g. `cover.jpg`.
- Names are case-sensitive. `signal_down_003/` is a different folder from `SIGNAL_DOWN_003/`, and `SIGNAL_DOWN_003.mp3` a different file from `signal_down_003.mp3`. The build looks only for the capital folder and the lowercase files.
- Avoid spaces in file names.

## The tracklist file

Plain text, one track per line: the start time, then `Artist - Title`, then the label in square brackets. The label is optional.

```
# Signal Down 003 - lines starting with # are ignored
00:00 Artist Name - Track Title [Label]
04:12 Artist Name - Track Title [Label]
1:02:30 Artist Name - Track Title
```

- Time is `mm:ss`, or `h:mm:ss` past the hour.
- Use `-` (space, dash, space) between artist and title. The site splits on the first one, so a title can contain a dash but an artist name should not.
- Save it as UTF-8 (the default in Notepad and VS Code).
- If a line can't be read, the build stops and the log names the file and line number. The site keeps showing the previous version until you fix it and rebuild.

## The manifests

There are two kinds.

**`manifest.json` at the top of the bucket** lists the episode IDs. Each ID is also its folder name. The order doesn't matter: the site sorts by date.

```json
{
  "episodes": ["SIGNAL_DOWN_001", "SIGNAL_DOWN_002"]
}
```

**`manifest.json` inside each episode folder** describes that episode. Only `title` and `date` are required.

```json
{
  "id": "SIGNAL_DOWN_001",
  "title": "Cold Start",
  "date": "2026-12-23",
  "summary": "One line for cards, link previews and podcast apps.",
  "description": "Longer notes for the episode page. **Markdown** works.",
  "duration": "1:00:57",
  "mixcloud": "https://www.mixcloud.com/your-name/signal-down-001/",
  "player": "own",
  "download": false,
  "cover": "cover.jpg",
  "shorts": ["short_01.mp4", "short_02.mp4"]
}
```

Why two: everything about an episode lives in its own folder, so uploading or fixing one episode never touches the others. The top-level list is still needed because a public bucket can't be browsed, so the site has to be told which episodes to read. The build reads one small extra file per episode, which takes a fraction of a second. If a listed folder has no `manifest.json`, or one has a mistake, the build stops and names the file, and the live site keeps the previous version.

| Field         | What it does                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `title`       | Episode title, shown as `SIGNAL DOWN 001: Title`.                                                            |
| `date`        | Release date, `YYYY-MM-DD` (UTC). The episode stays hidden until then.                                       |
| `dateLabel`   | Optional text shown in front of the date, e.g. `"Preview release"` gives "Preview release 23 December 2026". |
| `summary`     | Optional one-liner. Defaults to the first paragraph of `description`.                                        |
| `description` | Optional Markdown for the episode page.                                                                      |
| `duration`    | Optional length shown in the header, e.g. `"58:20"`.                                                         |
| `mixcloud`    | Optional Mixcloud show URL.                                                                                  |
| `player`      | `own` (the site's player), `mixcloud` (embed only) or `both`. Defaults to `own`.                             |
| `download`    | `true` shows the Download MP3 button and adds the episode to the podcast feed. Defaults to `false`.          |
| `cover`       | Optional image file in the episode folder, or a full URL.                                                    |
| `shorts`      | Optional list of files in the episode's `shorts/` folder. They show as clips on the episode page.            |
| `mp3`         | Optional full URL that replaces `<ID>/<id>.mp3`. Only needed for testing with a file hosted elsewhere.       |
| `id`          | Optional, e.g. `SIGNAL_DOWN_001`. If you add it, it must match the ID in the top-level manifest.             |

Check the JSON before uploading: a missing comma or quote stops the build with a message saying what is wrong. Pasting it into [jsonlint.com](https://jsonlint.com) or opening it in VS Code shows mistakes straight away.

---

## Step 1: Domain on Cloudflare

`signal-down.com` was bought through Cloudflare Registrar, so its DNS is already on Cloudflare. The full domain setup (website, www, email) is in [domain-setup.md](domain-setup.md). For R2 you only need the domain to show **Active** in the Cloudflare dashboard.

## Step 2: Turn on R2

1. In the Cloudflare dashboard, open **R2 Object Storage** from the left menu (under **Storage & databases** on newer layouts).
2. Click **Purchase R2 plan** or **Get started**. Cloudflare asks for a payment method even for the free tier. You are only charged if you go past the free allowance (10 GB stored, which is roughly five years of monthly mixes).

## Step 3: Create the bucket

1. In R2, click **Create bucket**.
2. Name it, for example `signal-down-media`. The name is private: listeners only see your custom domain.
3. Leave **Location** on **Automatic** and **Storage class** on **Standard**, then click **Create bucket**.

## Step 4: Connect a public custom domain

This makes the files reachable at `https://media.signal-down.com/...`. The bucket's page in the Cloudflare dashboard (`dash.cloudflare.com/.../buckets/signal-down-media`) is only for you to manage the files. It is not a public address, and it doesn't work as `MEDIA_URL`.

1. Open the bucket and go to **Settings**.
2. Under **Public access** > **Custom Domains**, click **Connect Domain** (or **Add**).
3. Enter `media.signal-down.com` and continue. Cloudflare creates the DNS record for you.
4. Wait for the status to show **Active**.

Leave the **r2.dev** public development URL turned off. It is rate-limited and meant only for testing, and it gets none of Cloudflare's caching.

## Step 5: Allow the website to use the files (CORS)

The player streams the MP3 from a different domain than the website, so the bucket needs to allow it.

1. In the bucket's **Settings**, find **CORS Policy** and click **Add CORS policy** (or **Edit**).
2. Switch to the JSON view, paste the following, and keep the GitHub and localhost lines for testing:

```json
[
  {
    "AllowedOrigins": [
      "https://signal-down.com",
      "https://www.signal-down.com",
      "https://decoybreaks.github.io",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges"],
    "MaxAgeSeconds": 86400
  }
]
```

3. Save.

The `localhost` line lets you test on your own computer. If you add CORS after files were already being served, purge the cache for `media.signal-down.com` (Caching > Configuration > Purge Cache) so the new headers show up.

## Step 6: Upload files

### Option A: the dashboard (simplest)

1. Open the bucket and click **Upload**.
2. Drag the whole `SIGNAL_DOWN_003` folder in, with its own `manifest.json` inside. The folder structure is kept.
3. Upload the top-level `manifest.json` the same way, at the top level, not inside a folder.

The dashboard is fine for a few files a month. For big batches, or if a large MP3 upload fails, use rclone.

### Option B: rclone (best for regular uploads)

rclone copies folders to R2 from the command line and only uploads what changed.

**Create an API token (once):**

1. In R2, open **Manage API tokens** (on the R2 overview page) and click **Create API token**. Pick an **Account** token if you are offered the choice.
2. Permission: **Object Read & Write**. Under the bucket scope, choose **Apply to specific buckets only** and pick `signal-down-media`.
3. Create it, then copy the **Access Key ID**, **Secret Access Key** and the **S3 endpoint** (`https://<account-id>.r2.cloudflarestorage.com`). The secret is shown only once. Keep these private and never put them in the repo.

**Install and configure rclone (once):**

```powershell
winget install Rclone.Rclone
```

Open a new terminal and run `rclone config`, then answer:

- `n` for a new remote, name it `r2`
- Storage: `s3`
- Provider: `Cloudflare`
- `env_auth`: `false`, then paste the Access Key ID and Secret Access Key
- Region: `auto`
- Endpoint: the S3 endpoint from above
- Accept the defaults for the rest

Then add `no_check_bucket = true` to the `[r2]` section of the rclone config file (`rclone config file` shows where it is). A token limited to one bucket needs it, or uploads fail with 403 errors.

**Upload an episode folder and the top-level manifest:**

```powershell
rclone copy .\SIGNAL_DOWN_003 r2:signal-down-media/SIGNAL_DOWN_003 --progress
```

```powershell
rclone copyto .\manifest.json r2:signal-down-media/manifest.json
```

**Check what is in the bucket:**

```powershell
rclone tree r2:signal-down-media
```

A tidy way to work is one local folder, e.g. `Documents\signal-down-media`, laid out exactly like the bucket. Then `rclone copy .\ r2:signal-down-media --progress` from inside it uploads everything new.

## Step 7: Check it works

Open `https://media.signal-down.com/manifest.json`, `https://media.signal-down.com/SIGNAL_DOWN_001/manifest.json` and `https://media.signal-down.com/SIGNAL_DOWN_001/signal_down_001.tracklist.txt` in a browser. Each should show the file's text. The MP3 link should play in the browser.

## Step 8: Point the website at the bucket

1. In the GitHub repo, go to **Settings** > **Secrets and variables** > **Actions** > **Variables** tab > **New repository variable**.
2. Name: `MEDIA_URL`. Value: `https://media.signal-down.com` (no slash at the end).
3. Go to **Actions** > **Checks and deploy** > **Run workflow** to rebuild now.

To try the real bucket on your computer:

```powershell
$env:MEDIA_URL="https://media.signal-down.com"; npm run dev
```

Without `MEDIA_URL`, the site uses the sample copy in `public/media/` (same layout as the bucket). You can drop a real MP3 into `public/media/SIGNAL_DOWN_001/` (as `signal_down_001.mp3`) to test locally. Audio and video there are ignored by git.

## Releasing an episode

Episodes come out on the **second Friday of every month**. The 2027 dates start 8 January, 12 February, 12 March, 9 April, 14 May and 11 June 2027. Put the release date in the episode's `manifest.json` as `"date"`.

You can upload an episode, and list it in the top-level manifest, any time before its date. It stays hidden until then.

1. Pick the ID, e.g. `SIGNAL_DOWN_003`, and make the folder `SIGNAL_DOWN_003` with its `manifest.json` (title and release date), `signal_down_003.mp3`, `signal_down_003.tracklist.txt` and any shorts.
2. Upload the folder.
3. Add the ID to the top-level `manifest.json` and upload it.
4. That's it. The site rebuilds every morning at 05:15 UTC, so on release day the episode appears at about 05:20 UTC. To publish sooner, run the deploy workflow by hand from the Actions tab.

## Caching

The website asks for fresh manifests and tracklists on every build, so cached copies never hold back a release. MP3s and videos are cached by Cloudflare close to listeners. Files over 512 MB are not cached on the free plan, but they are still served. A 60-minute 320 kbps MP3 is about 144 MB.

If you replace a file with a new version under the same name, purge it from the cache (Caching > Configuration > Custom Purge, enter the file's URL), or upload it under a new name.

## Sources

- [Cloudflare R2: public buckets and custom domains](https://developers.cloudflare.com/r2/buckets/public-buckets/)
- [Cloudflare R2: configure CORS](https://developers.cloudflare.com/r2/buckets/cors/)
- [Cloudflare R2: upload objects](https://developers.cloudflare.com/r2/objects/upload-objects/)
- [Cloudflare R2: limits](https://developers.cloudflare.com/r2/platform/limits/)
- [Cloudflare R2: rclone](https://developers.cloudflare.com/r2/examples/rclone/)
- [Cloudflare cache and R2](https://developers.cloudflare.com/cache/interaction-cloudflare-products/r2/)
