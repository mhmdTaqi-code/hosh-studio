# HOSH Studio

**Live preview:** <https://mhmdtaqi-code.github.io/hosh-studio/>


Portfolio of **Mohammad Taqi** — Iraqi architect-developer working on BIM automation and
generative AI. React front end, real 3D model viewer, and an admin dashboard so the site's
content is edited from a browser instead of by editing code.

Built on the **HOSH** design language: three materials (bitumen dark ground, vellum light
ground, kashani turquoise as the single accent), zero corner radius, sections numbered like
a drawing set (A-000 → A-501), and one motion idea — things are *drafted into existence*.

---

## Run it

```bash
npm install
npm run dev
```

- Site — <http://localhost:5175>
- Admin — <http://localhost:5175/admin>
- API — <http://localhost:5176>

`npm run dev` starts the Vite dev server and the API together. To run them apart use
`npm run dev:web` and `npm run dev:api`.

### Admin password

The default is `hosh-admin`. **Change it before this server is reachable by anyone else:**

```bash
cp .env.example .env      # then edit ADMIN_PASSWORD and ADMIN_SECRET
```

The dashboard shows a warning banner for as long as the defaults are in use.

---

## What the dashboard controls

| Tab | What you can do |
|---|---|
| **Projects** | Add, edit, reorder and delete projects — bilingual title/description, year, location, tags, a card image, and three captioned image lists (**views**, **drawings**, **concept**) that build the project page |
| **3D models** | Upload `.glb` / `.gltf` / `.fbx` with a live progress bar, set the display name and scale, and mark one as the hero model shown in sheet A-201 |
| **Gallery** | Upload renders with captions |
| **Messages** | Everything sent through the contact form, with reply / read / delete |
| **Settings** | Portrait photo, CV PDF, owner name, email, and the hero and about copy in both English and Arabic |

## The contact form

`POST /api/contact` **always stores** the message in `server/data/db.json`, so nothing is ever
lost, and it shows up under **Messages** in the dashboard. Email delivery is layered on top:
set `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS` and each message is also forwarded to the address
in Settings, with `Reply-To` set to the sender.

For Gmail, `SMTP_PASS` must be a 16-character **App Password** (Google Account → Security →
2-Step Verification → App passwords), not the normal account password. Until that is set, the
dashboard shows a banner saying messages are stored but not forwarded.

Spam handling: a hidden honeypot field plus a five-messages-per-hour limit per IP.

Everything saves to `server/data/db.json`; uploaded files land in `server/uploads/` and are
served from `/uploads/…`. Both are gitignored, so the repo stays clean and your content stays local.

---

## Weight

Measured on this project, not estimated.

| | Before | After | |
|---|---|---|---|
| First-load JS (gzip) | 325 kB | **62 kB** | code splitting |
| The 3D model | 22.19 MB | **593 kB** | FBX → Draco GLB + WebP |
| Whole `dist/` | 26.38 MB | **3.43 MB** | both, plus dropping raw source art |

Three things did all of it:

**1 — Split the bundle.** `three` + `drei` are ~950 kB. They used to sit in the single
main chunk, so every visitor paid for them even if they never scrolled to sheet A-201.
`ModelViewer` and the admin dashboard are now `React.lazy()` imports, so they load only when
actually reached. This is the biggest win and it costs nothing visually.

**2 — Convert the model.** An FBX is an authoring format, not a delivery format. Draco
compresses the geometry and WebP the textures:

```bash
npm run model                              # source-assets/3d.fbx → public/models/3d.glb
```

**Do not reach for `gltf-transform optimize` here.** That preset runs `join`, `flatten` and
`palette`, which on this model collapsed **124 meshes into 4** and **16 materials into 6** —
the mall's arcade columns and most of its material assignments disappeared. `build-model.mjs`
runs only shape-preserving passes (`dedup`, `prune`, `webp`, `draco` at 16-bit positions) and
keeps all 124 meshes, at 0.85 MB instead of 0.58 MB. The extra 270 kB buys back the building.

**3 — Don't ship source art.** `public/` is copied verbatim into `dist/`, so the 22 MB FBX
and its loose textures were being deployed even though nothing loaded them. They now live in
`source-assets/`, which is gitignored.

For photos:

```bash
npm run image ~/Desktop/me.jpg portrait    # → public/img/portrait-{640,960,1400}.webp + a .jpg fallback
```

---

## Deploying

There are two deploys, and they are not equivalent.

**GitHub Pages** (`.github/workflows/pages.yml`, live on every push to `main`) is a *preview*.
It has no server, so it reads the build-time snapshot in `public/content.json`; the dashboard
and the contact form are deliberately absent there — the form becomes a mail link.

**The Docker stack below** is the real thing: dashboard, uploads, contact form, all of it.


The whole app — site, API, dashboard and uploads — runs as one Docker stack behind
[Caddy](https://caddyserver.com), which obtains and renews the HTTPS certificate by itself.
Content and uploads live on a named volume, so redeploying never wipes them.

```bash
docker compose up -d --build
```

### On a fresh server

Any Ubuntu box works; a $6/month DigitalOcean droplet is plenty (the GitHub Student Pack's
$200 credit covers about three years of that).

1. Point an **A record** for your domain at the server's IP.
2. SSH in and run:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/USER/hosh-studio/main/deploy/setup.sh) https://github.com/USER/hosh-studio.git example.com you@example.com
```

That installs Docker, clones the repo, generates `.env` with a fresh admin password and
session secret, opens the firewall, and starts everything. It prints the admin password once —
save it. Re-running it is safe and just updates the site.

To deploy a change afterwards:

```bash
cd /opt/hosh-studio && git pull && docker compose up -d --build
```

### Environment

`.env` on the server holds:

| | |
|---|---|
| `SITE_DOMAIN` | the domain Caddy issues the certificate for |
| `ADMIN_EMAIL` | Let's Encrypt contact address |
| `ADMIN_PASSWORD`, `ADMIN_SECRET` | dashboard login — generated by the setup script |
| `SMTP_*` | optional; makes contact-form messages arrive by email |

In production the app sets `trust proxy` (so the contact-form rate limit sees real visitor
IPs) and marks the session cookie `secure`, so it never travels in the clear.

## Architecture projects

A project with views or drawings turns its card into a **project page** — a full-screen
overlay with the hero render, a facts column (year, location, counts), then the concept
sheets, the remaining views, the drawings on white, and finally the whole presentation board.

Any image opens in a **pan-and-zoom lightbox** (scroll or ± to zoom, drag to pan, arrow keys
to step through the set, Esc to close). The presentation board is the reason that exists: the
original panel is 14998×9999, so the lightbox shows a 2200px preview (390 kB) and only swaps
in the 6000px version (1.9 MB) once you actually zoom past 1×.

Assets are built from the original project exports, not cropped out of the board:

```bash
node scripts/build-tower-assets.mjs
```

That reads the Tower folder's PNGs and writes `public/img/projects/tower/` — renders at two
widths, drawings at 2000px flattened onto white (several export with transparency, which would
otherwise render as black boxes), and the board at both resolutions. 7.1 MB total, all lazily
loaded behind the project page.

## The 3D viewer

`src/three/ModelViewer.jsx` — react-three-fiber, loaded only when the section is approached
so a 20 MB model never blocks first paint.

- **GLB and FBX** both supported; the format is picked from the file extension
- **Auto-fit** — the model is recentred on the origin and rescaled, because FBX out of CAD
  tools arrives in centimetres or millimetres and would otherwise land inside the camera
- **Shaded / wireframe toggle** — the drafting view, in paper white
- Drafting-sheet ground grid, contact shadows, a kashani rim light, orbit + zoom
- Progress percentage while loading, and a graceful message where WebGL is unavailable

`public/models/3d.glb` ships as the fallback so sheet A-201 is never empty. Anything you
publish from the dashboard replaces it. The Draco decoder is served from `public/draco/gltf/`
rather than a CDN, so the viewer keeps working offline.

> **Always convert before publishing.** Uploading a raw FBX through the dashboard works, but
> a 22 MB FBX is a 22 MB download for every visitor. Run `npm run model <file>` first and
> upload the GLB it produces — same model, ~38× smaller.

---

## Layout

```
src/
  components/   ui.jsx (Button, Tag, SheetHeading, DimensionLine, Callout, DataTable,
                Logo, Reveal, Sheet), NavBar, Footer, ProjectCard
  three/        ModelViewer.jsx
  pages/        Home.jsx — the A-000 → A-501 sheet set
  admin/        AdminApp.jsx — login + the four dashboard tabs
  lib/          api.js (fetch wrapper, XHR upload with progress), i18n.jsx
  styles/       tokens.css (the design language), app.css
server/
  index.js      Express API
  store.js      JSON store with atomic writes
  auth.js       HMAC session cookie, constant-time password check
scripts/
  smoke.mjs     End-to-end API test
```

## Bilingual

English is primary; the **ع** toggle flips `dir="rtl"` on the root and switches to
IBM Plex Sans Arabic. Sheet numbers, dimensions and codes stay LTR inside `<bdi>` — like a
real Iraqi drawing set: Arabic titles, Latin numerals. The choice persists in `localStorage`.

## Tests

```bash
npm run dev:api          # in one terminal
node scripts/smoke.mjs   # in another
```

14 checks covering public reads, anonymous writes being rejected, wrong-password rejection,
login, project create/update, file upload, unsupported-extension rejection, model publishing,
cleanup, and sign-out invalidating the session.

---

## Before going live

- [ ] Set `ADMIN_PASSWORD` and `ADMIN_SECRET` in `.env` — the dashboard warns until you do
- [ ] Set `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` so contact messages reach your inbox
- [ ] Serve over HTTPS and add `secure: true` to the session cookie in `server/index.js`
- [ ] Point a domain at the host and update the `<title>` / description in `index.html`

Everything else is already in place: the portrait, both projects, the 3D model, and the
bilingual copy all ship with the repo.
