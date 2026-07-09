# Resthetic Home Decor — Website

A three-page marketing site (Home, About, Contact) built for Resthetic Home
Decor, styled from the brand logo: ivory ground, deep teal type, brass
hairline accents, and a recurring calla-lily line motif echoing the emblem.

## What's inside

```
resthetic-site/
├── index.html          Home page
├── about.html           About page
├── contact.html         Contact page
├── css/style.css        All styling (design tokens at the top of the file)
├── js/main.js            Mobile nav, scroll reveal, contact form handling
├── js/footer.js          Shared footer, injected on every page
├── images/
│   └── resthetic-logo.png
├── server.js             Tiny Express server (for Render / Node hosting)
├── package.json
├── render.yaml            Render deploy config (optional, see below)
└── .gitignore
```

No build step, no framework — plain HTML/CSS/JS, so it's easy to read and
change in VS Code.

## Running it locally

You'll need [Node.js](https://nodejs.org) 18+ installed.

```bash
npm install
npm start
```

Then open **http://localhost:3000**.

(You can also just double-click `index.html` to preview without a server —
everything except the shared footer will work, since that's injected by
`js/footer.js`.)

## What still needs your input

- **Contact details** — email, phone, studio address and hours are marked
  "coming soon" in `contact.html` (search for `pending`) and in the footer
  (`js/footer.js`). Replace those once the business owner confirms them.
- **Social links** — the Instagram / Facebook / Pinterest icons in
  `contact.html` currently point to `#`. Swap in real URLs.
- **Contact form** — the form in `contact.html` currently just shows a
  "message received" confirmation in the browser; it isn't wired to an
  inbox. Easiest options:
  - A form service like [Formspree](https://formspree.io) or
    [Getform](https://getform.io) — just change the `<form>` tag's `action`
    and `method`.
  - Or add a small `/api/contact` route to `server.js` that emails you
    (e.g. via [Resend](https://resend.com) or Nodemailer) and have the form
    `POST` there instead of being intercepted by `js/main.js`.
- **Photography** — the gallery on the home page and the map area on the
  contact page are placeholder panels (dashed icon + label). Drop real
  photos into `images/` and swap the `.showcase-item` /
  `.split-media` blocks in the HTML for `<img>` tags once you have them.
- **Map embed** — once the studio address is confirmed, swap the "Map
  coming soon" panel in `contact.html` for a Google Maps iframe embed.

## Deploying to Render

**Option A — Web Service (Node/Express), recommended since it matches this repo:**

1. Push this folder to a GitHub repository.
2. In Render: **New → Web Service** → connect the repo.
3. Render should auto-detect the settings from `render.yaml`. If not, set:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
4. Deploy. Render will give you a live `.onrender.com` URL.

**Option B — Static Site (no server needed):**

Since this site has no backend logic of its own, you could alternatively
deploy it as a Render **Static Site** instead of a Web Service:

1. **New → Static Site** → connect the repo.
2. **Build command:** leave blank
3. **Publish directory:** `.` (project root)

Either option works — Option A keeps `server.js` in play (handy if you
later add a `/api/contact` route), Option B is marginally simpler if the
site stays purely static.

## Editing the design

All colors, fonts and spacing live at the top of `css/style.css` under
`:root`. Change a value there and it updates across all three pages —
nothing is hardcoded per-page.
