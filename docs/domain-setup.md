# Setting up signal-down.com

You bought `signal-down.com` through Cloudflare Registrar, so its DNS is already on Cloudflare and there is nothing to change at a registrar. What is left:

| Address                  | What serves it                    | Set up in |
| ------------------------ | --------------------------------- | --------- |
| `signal-down.com`        | the website, on GitHub Pages      | Steps 2–5 |
| `www.signal-down.com`    | redirects to `signal-down.com`    | Steps 2–5 |
| `media.signal-down.com`  | MP3s, tracklists and shorts on R2 | Step 6    |
| `hello@` and `bookings@` | forwarded to your normal inbox    | Step 7    |

Do the steps in order. Cloudflare and GitHub move buttons around now and then, so a name may differ slightly.

## Step 1: Check the starting point

1. Log in at [dash.cloudflare.com](https://dash.cloudflare.com) and click **signal-down.com**.
2. Open **DNS** > **Records**.
3. A fresh Registrar domain usually has no records. If you see any **A**, **AAAA** or **CNAME** records for `signal-down.com` (shown as `@` or the bare domain) or for `www`, delete them, unless you know you need them. Leftover records there stop GitHub from issuing the HTTPS certificate.
4. Make sure there is no wildcard record (name `*`). It would let anyone point a GitHub Pages site at your domain.

## Step 2: Verify the domain with GitHub

This proves to GitHub that you own the domain, so nobody else can attach it to their own Pages site. It takes two minutes.

1. Signed in to GitHub as `decoybreaks`, click your profile picture > **Settings** > **Pages** (left menu, under Code, planning, and automation). These are your account settings, not the repo settings.
2. Click **Add a domain**, enter `signal-down.com`, and click **Add domain**.
3. GitHub shows a **TXT** record: a name like `_github-pages-challenge-decoybreaks` and a value (a long code).
4. In Cloudflare **DNS** > **Records**, click **Add record**:
   - Type: `TXT`
   - Name: `_github-pages-challenge-decoybreaks` (exactly as GitHub shows it, without `.signal-down.com` on the end; Cloudflare adds that)
   - Content: the code from GitHub
   - TTL: Auto
5. Save, wait a minute, then click **Verify** on GitHub. If it fails, wait a few more minutes and try again.

Leave the TXT record in place for good. Removing it un-verifies the domain.

## Step 3: Point the domain at GitHub Pages

In Cloudflare **DNS** > **Records**, add these records. For every one of them, click the orange cloud so it turns **grey (DNS only)**. GitHub has to see visitors directly to issue its free HTTPS certificate, and that fails while Cloudflare's proxy sits in front.

**Four A records** (Name: `@`, which means `signal-down.com`):

| Type | Name | IPv4 address      | Proxy status |
| ---- | ---- | ----------------- | ------------ |
| A    | @    | `185.199.108.153` | DNS only     |
| A    | @    | `185.199.109.153` | DNS only     |
| A    | @    | `185.199.110.153` | DNS only     |
| A    | @    | `185.199.111.153` | DNS only     |

**Four AAAA records** (IPv6, optional but recommended):

| Type | Name | IPv6 address          | Proxy status |
| ---- | ---- | --------------------- | ------------ |
| AAAA | @    | `2606:50c0:8000::153` | DNS only     |
| AAAA | @    | `2606:50c0:8001::153` | DNS only     |
| AAAA | @    | `2606:50c0:8002::153` | DNS only     |
| AAAA | @    | `2606:50c0:8003::153` | DNS only     |

**One CNAME record for www:**

| Type  | Name | Target                  | Proxy status |
| ----- | ---- | ----------------------- | ------------ |
| CNAME | www  | `decoybreaks.github.io` | DNS only     |

The CNAME target is the account name plus `.github.io`, without the repo name.

## Step 4: Tell the repo about the domain

1. Make sure the site has been deployed once. In the repo, **Settings** > **Pages** > **Source** must be **GitHub Actions**, and a deploy must have finished (Actions tab, green tick).
2. In the repo, go to **Settings** > **Pages** > **Custom domain**, type `signal-down.com`, and click **Save**.
3. GitHub runs a DNS check. When it says **DNS check successful**, you are done here. If it complains, wait 10 minutes and click **Check again**; new records can take a little while to show up.

No `CNAME` file is needed in the repo. With GitHub Actions deploys, the custom domain is stored in these settings.

Because `www` points at GitHub too, GitHub automatically redirects `www.signal-down.com` to `signal-down.com`.

## Step 5: Turn on HTTPS

1. Still in **Settings** > **Pages**, wait for the **Enforce HTTPS** checkbox to become clickable. GitHub is requesting the certificate in the background. This normally takes a few minutes, occasionally up to an hour (GitHub says up to 24 hours).
2. Tick **Enforce HTTPS**. Visitors to `http://` are then sent to `https://`.
3. Rebuild the site once so it picks up the new address for its links and podcast feed: **Actions** > **Deploy to GitHub Pages** > **Run workflow**. The workflow reads the domain from the Pages settings by itself.

If the checkbox stays greyed out for over an hour: check that all records from Step 3 are grey-cloud (DNS only), that no extra A, AAAA or CNAME records exist for `@` or `www`, then remove the custom domain in **Settings** > **Pages**, save, and add it again. That restarts the certificate request.

## Step 6: The media subdomain for R2

Follow [cloudflare-r2-setup.md](cloudflare-r2-setup.md) from Step 2 (turn on R2). When it asks for the custom domain, use `media.signal-down.com`.

Unlike the website records, `media.signal-down.com` **stays proxied (orange cloud)**. Cloudflare creates that record itself when you connect the domain to the bucket, and the proxy is what gives the MP3s free caching.

Also set the SSL mode: **SSL/TLS** > **Overview** > set encryption mode to **Full (strict)**. This only affects proxied addresses like `media.`; the website records are grey-cloud, so GitHub handles their HTTPS.

## Step 7: Email addresses (optional, free)

Email Routing forwards `hello@signal-down.com` and `bookings@signal-down.com` to your normal inbox. It forwards only: replies come from your normal address.

1. In Cloudflare, open **signal-down.com** > **Email** > **Email Routing** and click **Get started** (or **Enable Email Routing**).
2. Create the first address: custom address `hello`, action **Send to an email**, destination your normal inbox.
3. Cloudflare sends a verification email to that inbox. Click the link in it.
4. Cloudflare offers to add the needed **MX** and **TXT** records. Click **Add records and enable**.
5. Under **Routing rules**, click **Create address** and add `bookings` the same way.
6. Put the addresses in `site.config.ts` so the site shows them:

```ts
email: "hello@signal-down.com",
bookingEmail: "bookings@signal-down.com",
```

Test it by sending a mail to `hello@signal-down.com` from another account.

## Step 8: Check everything

In PowerShell:

```powershell
Resolve-DnsName signal-down.com -Type A
```

Should list the four `185.199.x.153` addresses.

```powershell
Resolve-DnsName www.signal-down.com -Type CNAME
```

Should show `decoybreaks.github.io`.

```powershell
Resolve-DnsName signal-down.com -Type MX
```

Should list Cloudflare's `route1/2/3.mx.cloudflare.net` servers if you did Step 7.

Then in a browser:

- `https://signal-down.com` shows the site with a padlock.
- `http://signal-down.com` and `https://www.signal-down.com` both end up at `https://signal-down.com`.
- `https://media.signal-down.com/manifest.json` shows the manifest (after the R2 guide).
- On an episode page, the player plays and the timestamps jump.

You can also look up the domain on [dnschecker.org](https://dnschecker.org) to see whether the records have reached DNS servers around the world.

## Adding more domains later

The `decoybreaks` account can serve several websites, each on its own domain:

- Each website is its own repo with its own **Settings** > **Pages** > **Custom domain**. `decoybreaks/signal-down` serves `signal-down.com` only. A Decoy artist site would be another repo, for example `decoybreaks/decoy-site`, set to its own domain.
- For each new domain, repeat Steps 1 to 5 in that domain's Cloudflare DNS: verify it under your account's Pages settings, add the same four A records, and point `www` at `decoybreaks.github.io`. GitHub tells the sites apart by domain name, so sharing the same addresses is fine.
- A repo has one custom domain. To send an extra domain to an existing site, use a Cloudflare **Redirect Rule** on that domain instead of a second Pages site.
- You don't need a repo called `decoybreaks.github.io`. Project repos with custom domains work without it.

## Sources

- [GitHub: managing a custom domain for GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [GitHub: verifying your custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)
- [GitHub: securing your Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
- [GitHub: troubleshooting custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/troubleshooting-custom-domains-and-github-pages)
- [Cloudflare: Email Routing](https://developers.cloudflare.com/email-routing/get-started/)
- [Cloudflare: R2 custom domains](https://developers.cloudflare.com/r2/buckets/public-buckets/)
