# MicroMate: expression-of-interest page

A one-page sign-up site for MicroMate, the micronutrient coach app (code in ~/micro-coach). Plain HTML, CSS and JavaScript with no build step, so it can be hosted free on GitHub Pages. Sign-ups go to a private Google Sheet through a small Google Apps Script.

| File | What it is |
| --- | --- |
| `index.html` | The page: all sections, the phone mock-up, SEO and link-preview tags |
| `styles.css` | Colours, fonts and layout (colours and fonts live in `:root` at the top) |
| `script.js` | Fills in the name, validates and sends the form, the share button |
| `fx.js` | Animations and the interactive phone demo (sample data only; nothing is sent) |
| `config.js` | **The settings to edit:** app name, contact email, site URL, Apps Script URL |
| `apps-script/Code.gs` | The Google Apps Script that writes sign-ups to the Sheet |
| `assets/` | `logo.svg` (the circular MM logo, redrawn from `~/micro-coach/micromate-ribbon-C-double-ring.png`), favicon, touch icon, link-preview image (`og-image.png`, made from `og-image.html`) |

The form asks for: email (required), first name, what they'd like help with, iPhone or Android, whether they'd test early, and an "I'm 18 or over" tick (required, because the app is for adults only).

---

## Preview locally

```sh
cd ~/micromate-waitlist
python3 -m http.server 8000
```

Open <http://localhost:8000>. Press Ctrl+C in that window to stop it.

Add `?demo-signup` to the address to try the whole sign-up flow without sending anything: <http://localhost:8000/?demo-signup>

---

## Rename the app

The app is currently called **MicroMate**.

**Quick way:** from the project folder, run this with the new name in place of `NewName`:

```sh
grep -rlF --exclude-dir=.git --exclude=README.md 'MicroMate' . | xargs perl -pi -e 's/\QMicroMate\E/NewName/g'
```

It updates `config.js`, the page and the link-preview tags in one go. For later renames, put the name at the time in place of `MicroMate` (in both spots). If the new name contains `@` or `$`, put a `\` before it.

**By hand:**
1. Change `SITE_NAME` in `config.js`. That updates every mention on the page.
2. Update the block marked `RENAME` at the top of `index.html` (title and Open Graph tags). Search engines and link previews read those directly and don't run JavaScript.

The preview image does show the name: after a rename, re-render it (see *Customising*).

Change the contact email (currently `micromate.app@gmail.com`) the same way:

```sh
grep -rlF --exclude-dir=.git --exclude=README.md 'micromate.app@gmail.com' . | xargs perl -pi -e 's/micromate\.app\@gmail\.com/new\@address.com/g'
```

---

## Connect the Google Sheet

This takes about 10 minutes. The Sheet stays private to your Google account. The script URL ends up public (it's in `config.js`), which is normal for a form like this: it can add rows but can't read them.

1. **Create the Sheet.** Go to <https://sheets.new> and name it something like *MicroMate interest*. Double-click the **Sheet1** tab at the bottom and rename it **`Waitlist`**.
   Leave row 1 empty: the script writes the headers itself. If you'd like friendlier headers later, rename them (e.g. `First name` instead of `first_name`), reorder the columns or add your own `notes` column. The script matches columns by header name.

2. **Add the script.** In the Sheet, click **Extensions → Apps Script**. Delete everything in `Code.gs`, paste in the full contents of `apps-script/Code.gs` from this folder, and click **Save** (the disk icon). Name the project *Waitlist* (top left).

3. **Test it from the editor.** In the function menu next to **Run**, choose **`testDoPost`**, then click **Run**.
   Google asks for permission the first time. Click **Review permissions**, pick your account, and you'll see *"Google hasn't verified this app"*. That's normal for your own scripts. Click **Advanced → Go to Waitlist (unsafe) → Allow**.
   The log should show `{"ok":true}`, and the `Waitlist` tab should now have a header row plus a row for `test@example.com`. Delete that test row and keep the headers.

4. **Deploy it as a web app.** Click **Deploy → New deployment**, then the gear icon next to *Select type* → **Web app**.
   - Description: `Waitlist v1`
   - Execute as: **Me**
   - Who has access: **Anyone** (not "Anyone with Google account", or sign-ups from the site will fail)

   Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

5. **Paste the URL into `config.js`:**

   ```js
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfy...your-id.../exec";
   ```

   Save, then commit and push (see *Publish* below).

**If you edit the script later:** go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same. (*New deployment* would create a new URL that you'd have to paste in again.)

What the script does with each sign-up:
- Adds a row with a timestamp, email, first name, goals, phone type, early-testing answer, `utm_*` tags, referrer and seconds spent on the page.
- Ignores bots that fill the hidden spam-trap field, but still replies "ok" so they learn nothing.
- Rejects invalid emails, sign-ups without the 18+ tick, and anything submitted less than 3 seconds after the page loaded.
- Stores everything as plain text. Nothing can run as a formula.
- Writes one sign-up at a time, so two people joining at the same moment can't clash.

---

## Test it

1. Open your `/exec` URL in a browser. You should see `{"ok":true,"message":"Waitlist endpoint is running..."}`.
2. Open the site with test tags, e.g. <http://localhost:8000/?utm_source=test&utm_medium=email&utm_campaign=launch>, fill in the form with your own email, wait a few seconds and tick **I'm 18 or over** and press **Register my interest**. A new row should appear within a couple of seconds, with the `utm_` columns filled in.
3. Try a broken email such as `sam@`. The form should show an error and send nothing.

**Troubleshooting**
- *"Sign-ups aren't switched on yet"*: `APPS_SCRIPT_URL` in `config.js` is still the placeholder.
- *"Sorry, we couldn't add you just then"*: check that access is set to **Anyone**, that the URL ends in `/exec` (not `/dev`), and that you deployed a **new version** after editing the script. In Apps Script, **Executions** (left sidebar) lists every sign-up attempt and any errors.
- *A column stays empty*: its header probably doesn't match. The script adds the standard header at the end of row 1 instead, so look there.

---

## Export the list

- **File → Download → Comma-separated values (.csv)** or **Microsoft Excel (.xlsx)**. Mailchimp, Kit, MailerLite and Brevo all import CSV.
- **Duplicates** (someone joined twice): select the `email` column, then **Data → Data cleanup → Remove duplicates**.
- **Removal requests:** delete the person's row here and remove them from your email tool.

Australia's Spam Act applies to the emails you send: say who you are, include a working unsubscribe link in every email, and act on unsubscribes within 5 working days.

---

## Publish on GitHub Pages

The page is set up for its final address, **https://micromate.app/** (`SITE_URL` in `config.js` and the `RENAME` block in `index.html`). You can publish it on GitHub first and add the domain later.

**1. Publish with GitHub Desktop**
1. **File → Add Local Repository…**, choose this folder, then **Add Repository**.
2. Click **Publish repository**. Pick a name (e.g. `micromate-site`), **untick "Keep this code private"** (free GitHub Pages needs a public repo), choose the account or organisation, and click **Publish Repository**.
3. On github.com, open the repo → **Settings → Pages**. Source **Deploy from a branch**, Branch **main**, folder **/ (root)**, **Save**.
4. After a minute or two it's live at `https://<account>.github.io/<repo-name>/`. The sign-up form and share button work there; link previews (the image when you paste the link in a chat) only start working once micromate.app is live.

For later changes, commit in GitHub Desktop and click **Push origin**.

**2. Add micromate.app later**
1. Buy `micromate.app` from any registrar (Cloudflare, Porkbun, Namecheap, etc.). `.app` domains only work over HTTPS; GitHub Pages provides the certificate for free.
2. Optional but recommended: on github.com go to your profile (or org) **Settings → Pages → Add a domain** and verify `micromate.app` with the TXT record it gives you. That stops anyone else using your domain on GitHub.
3. At the registrar, add these DNS records:
   - four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - a `CNAME` record for `www` pointing to `<account>.github.io`
4. In the repo → **Settings → Pages → Custom domain**, type `micromate.app` and **Save** (GitHub adds a `CNAME` file to the repo; pull it in GitHub Desktop). When the check goes green, tick **Enforce HTTPS**.
5. DNS can take up to a day. Then paste https://micromate.app into the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) to check the link preview.

---

## Before you launch

- [ ] Publish on GitHub, then point micromate.app at it (above)
- [ ] Connect the Google Sheet and send yourself a test sign-up from the live site
- [ ] If you add analytics (there's a commented spot in `<head>`), mention it in the footer privacy note

---

## Customising

- **Colours, fonts, spacing:** the `:root` block at the top of `styles.css`.
- **Goal chips:** in the form in `index.html`. The script accepts any goal names, so nothing else needs changing.
- **Wording:** every feature on the page matches what the app does today (photo, description and barcode logging; the 7-day view; food suggestions with "Not for me"; foods to leave out; pregnancy and breastfeeding with suggestions off; weight check-in; leaving a day out). Keep it that way when editing. Say "gaps" or "below target", never "deficiency" (the app's own rule).
- **Phone demo and sample numbers:** the sample day, the three logging flows and their effects are at the top of the phone section in `fx.js` (`BASE`, `FLOWS`). The nutrient tiles' numbers are in the same file. "Well below" in the demo stands in for the app's EAR line (75% here).
- **Preview image:** edit `assets/og-image.html`, then re-render the PNG from this folder:

  ```sh
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
    --window-size=1200,630 --virtual-time-budget=4000 \
    --screenshot="$PWD/assets/og-image.png" "file://$PWD/assets/og-image.html"
  ```

## How it's built

- **No frameworks or build step.** The page, CSS, JS and images come to roughly 100 KB before compression, plus two Google Fonts (Bebas Neue and Inter, as in the reels).
- **Why the form sends form-encoded data instead of JSON:** Apps Script can't answer the extra CORS check browsers make before a JSON request. A form-encoded POST counts as a "simple" request, so the browser skips that check, and Google's JSON reply can still be read.
- **Accessibility:** labelled fields, errors linked to their fields and read out by screen readers, visible focus outlines, AA colour contrast, keyboard-friendly chips, and all animation (grain, drifting lights, autoplay demo) switches off when the device asks for reduced motion. The phone demo works by keyboard too.
