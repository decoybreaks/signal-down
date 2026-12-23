# Putting the site on GitHub (decoybreaks/signal-down)

This takes the code in `C:\Users\Adam\Documents\project\signal-down` to the new repo [github.com/decoybreaks/signal-down](https://github.com/decoybreaks/signal-down) and turns on the website.

Already done on this computer:

- The folder's `origin` remote points at `https://github.com/decoybreaks/signal-down.git` (it used to point at the old frozenairmusic repo).
- Git is told to sign in to GitHub as `decoybreaks` for this folder (`git config --local credential.username decoybreaks`), so your old account isn't used by mistake.

Run the commands below in PowerShell, in the project folder.

## Step 1: Make the repo public

GitHub Pages is free only for public repos on a free account. In the repo, go to **Settings** > **General**, scroll to the **Danger Zone**, and use **Change visibility** > **Public** if it isn't already. Your keys are never in the repo, so this is safe.

## Step 2: Commit under the right name (optional)

Commits carry a name and email. To have them show up as `decoybreaks` on GitHub, use the account's private noreply address. Find it on GitHub under your profile picture > **Settings** > **Emails** (it looks like `12345678+decoybreaks@users.noreply.github.com`), then run, with your own address:

```powershell
git config --local user.email "12345678+decoybreaks@users.noreply.github.com"
```

```powershell
git config --local user.name "Decoy"
```

`--local` only affects this folder, so your other projects keep your usual details.

## Step 3: First commit

```powershell
cd C:\Users\Adam\Documents\project\signal-down
```

```powershell
git add -A
```

```powershell
git commit -m "Signal Down website"
```

## Step 4: Push

```powershell
git push -u origin master
```

The first time, Git Credential Manager (it comes with Git for Windows) opens a browser window to sign in. Sign in as **decoybreaks**, not your old account, and approve the access. Windows remembers it for later pushes.

If the browser shows the old account already signed in, sign out of github.com in that browser first, or pick **Sign in with a code** in the window that pops up.

**If the push fails with "Permission denied" or 403:** Windows probably used the old account's saved login. Open **Credential Manager** from the Start menu > **Windows Credentials**, remove the entries starting with `git:https://github.com`, and push again.

**Using a token instead of the browser:** on GitHub, profile picture > **Settings** > **Developer settings** > **Personal access tokens** > **Fine-grained tokens** > **Generate new token**. Repository access: only `decoybreaks/signal-down`. Permissions: **Contents** read and write, and **Workflows** read and write (needed because the repo contains GitHub Actions files). When Git asks for a password, paste the token. Never put it in a file in the repo.

## Step 5: Turn on GitHub Pages

1. In the repo, go to **Settings** > **Pages**.
2. Under **Build and deployment** > **Source**, choose **GitHub Actions**.
3. Go to the **Actions** tab. The push already started **Deploy to GitHub Pages**. If it failed because Pages wasn't on yet, open it and click **Re-run all jobs**, or use **Deploy to GitHub Pages** > **Run workflow**.
4. When it finishes with a green tick, the site is live at `https://decoybreaks.github.io/signal-down/`.

## Step 6: Connect the domain

Follow [domain-setup.md](domain-setup.md) to put the site on `signal-down.com`.

## Step 7: Point the site at the media bucket

Once the R2 bucket from [cloudflare-r2-setup.md](cloudflare-r2-setup.md) is live:

1. In the repo, go to **Settings** > **Secrets and variables** > **Actions** > **Variables** tab.
2. Click **New repository variable**. Name: `MEDIA_URL`. Value: `https://media.signal-down.com`.
3. **Actions** > **Deploy to GitHub Pages** > **Run workflow**.

Until then, the site shows the sample episodes in `public/media/`.

## Step 8: Require the checks on pull requests (optional)

After the **Checks and deploy** workflow has run once, go to **Settings** > **Rules** > **Rulesets** > **New branch ruleset**. Target the default branch, turn on **Require status checks to pass**, and add the **checks** and **build** jobs. Pull requests into `master` can then only be merged when formatting, lint, type check and build pass.

## Day to day

```powershell
git add -A
```

```powershell
git commit -m "Describe the change"
```

```powershell
git push
```

Every push to `master` redeploys the site, but only if the checks and build pass. The site also rebuilds by itself every morning at 05:15 UTC.
