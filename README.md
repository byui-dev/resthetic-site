# Resthetic Home Decor — Website

A three-page marketing site (Home, About, Contact) built for Resthetic Home
Decor, styled from the brand logo: ivory ground, deep teal type, brass
hairline accents, and a recurring calla-lily line motif echoing the emblem.

## What's inside

```
resthetic-site/
├── index.html          Home page
├── products.html         Shop / catalog page (Kitchen, Living Room, Bedroom, Bathroom, Accents)
├── finds.html            Curated Finds — dropshipped items outside the core categories
├── order.html            Order page (delivery calculator + PayFast checkout)
├── thankyou.html          Landing page after returning from PayFast
├── about.html           About page
├── contact.html         Contact page
├── css/style.css        All styling (design tokens at the top of the file)
├── js/main.js            Mobile nav, scroll reveal, contact form, product filters
├── js/order.js            Order page: quantity stepper, delivery pricing, PayFast handoff
├── js/footer.js          Shared footer, injected on every page
├── data/catalog.json      Shared product + delivery zone data (client & server)
├── lib/payfast.js         PayFast signature generation + payment field builder
├── images/
│   ├── resthetic-logo.png
│   └── products/          Product photography
├── server.js             Express server: static hosting + PayFast routes
├── package.json
├── render.yaml            Render deploy config (optional, see below)
├── .env                   Local environment variables (gitignored, not committed)
├── .env.example           Template showing which variables are needed
└── .gitignore
```

No build step, no framework — plain HTML/CSS/JS, so it's easy to read and
change in VS Code.

## Running it locally

You'll need [Node.js](https://nodejs.org) 18+ installed. A `.env` file
with PayFast sandbox credentials is already included, so you can run
this immediately without any extra setup:

```bash
npm install
npm start
```

Then open **http://localhost:3000**.

(You can also just double-click `index.html`, `about.html`, or
`contact.html` to preview without a server. `order.html` and `finds.html`
need the server running, though — `order.html` fetches
`data/catalog.json` and posts to `/api/create-payment`, neither of which
works over a plain `file://` page.)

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
- **Category structure** — the Shop page (`products.html`) is organized
  around five categories: **Kitchen, Living Room, Bedroom, Bathroom,
  Accents**. Filter tabs only appear for categories that currently have
  real inventory (right now: Kitchen and Accents) — the others fold back
  in automatically once you add their first real item, following the same
  pattern as the existing categories (add the `<button class="filter-btn"
  data-filter="livingroom">Living Room</button>` tab, then product cards
  with `data-category="livingroom"`).
- **Curated Finds** (`finds.html`) — a separate page for dropshipped items
  that don't fit the five core categories above. It's built and linked in
  the main nav ("Finds") but currently shows an empty state, since there's
  no inventory yet. Since Finds items are also held and shipped from
  Munsieville stock, they can use the same `DELIVERY_ZONES` pricing as
  everything else — no separate delivery logic needed.
- **Photography** — the dining table mats now have a real photo across
  the homepage, Shop page, and Order page
  (`images/products/dining-mats.jpg`). Any *future* products still use the
  placeholder pattern (dashed icon) — follow the same approach (drop the
  photo into `images/products/`, then replace the placeholder `<svg>`
  block with an `<img>` tag) as more items come in.
- **Payment gateway** — live: PayFast is wired in end-to-end (payment
  creation, hosted checkout handoff, and the ITN webhook that confirms
  real payment). See the "PayFast payment integration" section below for
  how it works and how to test it before going live.
- **Delivery pricing** — the zone rates in `data/catalog.json`
  (`deliveryZones`) are *estimates* based on published 2026 South African
  courier rate cards (The Courier Guy Economy/Overnight, Fastway, PUDO) for
  a small, light parcel shipped from Munsieville, Krugersdorp. They are
  not live courier quotes. Once you set up an account with a courier
  (e.g. The Courier Guy or Fastway both have simple APIs), swap these flat
  zone rates for a real rate lookup, or simply adjust the numbers by hand
  as you learn your actual shipping costs.
- **Adding more products** — products now live in one place:
  `data/catalog.json`, shared by both the Order page and the server (so
  the price the customer sees and the price PayFast actually charges can
  never drift apart). To add a new item, add an entry under `products` in
  `data/catalog.json` (name, category, price, unitLabel, image, alt), add
  a matching `<option>` in the `#product-select` dropdown in
  `order.html`, and add its card to `products.html`. "Order now" buttons
  can preselect an item by linking to `order.html?product=<key>` (e.g.
  `order.html?product=wine-opener-set`).
- **Map embed** — once the studio address is confirmed, swap the "Map
  coming soon" panel in `contact.html` for a Google Maps iframe embed.

## PayFast payment integration

Real payments are wired in via [PayFast](https://www.payfast.co.za), South
Africa's most common small-business gateway. Here's how it works and what
you need to know to run and deploy it.

### How it works

1. The customer fills in the order form on `order.html` and clicks
   **Proceed to payment**.
2. The browser sends the order to `POST /api/create-payment` on the
   server. **The server recalculates the price itself** from
   `data/catalog.json` — it never trusts a total sent from the browser,
   so the price can't be tampered with in dev tools.
3. The server builds the PayFast payment fields (including a signed
   `signature`) and returns them to the browser, which auto-submits a
   hidden form to PayFast's hosted payment page.
4. The customer pays on PayFast (card, EFT, etc.) and is redirected back
   to `thankyou.html`.
5. Separately, PayFast calls `POST /api/payfast-notify` — the **ITN
   (Instant Transaction Notification)** — directly from its own servers.
   This is the only step that's actually trusted to mark a payment as
   real: the server verifies the signature, double-checks with PayFast's
   own `/eng/query/validate` endpoint, and re-derives the expected amount
   from the catalog before accepting it. Confirmed orders are appended to
   `orders.log` (gitignored — it will contain customer details).

### Environment variables

Copy `.env.example` to `.env` and fill in:

| Variable | What it is |
|---|---|
| `PAYFAST_MERCHANT_ID` | From your PayFast dashboard → Settings → Integration |
| `PAYFAST_MERCHANT_KEY` | Same page as above |
| `PAYFAST_PASSPHRASE` | Optional but recommended — set one in PayFast's dashboard, then put the exact same value here. Leave blank if you haven't set one. |
| `PAYFAST_MODE` | `sandbox` while testing, `live` once ready for real payments |
| `SITE_URL` | Your site's public URL once deployed (e.g. `https://resthetic-site.onrender.com`). Leave blank locally. |

A `.env` is already included for local development with the credentials
you provided, defaulted to `sandbox` mode. **`.env` is gitignored — it will
never be pushed to GitHub.** When you deploy to Render, add the same
variables under the service's **Environment** tab (Render won't read your
local `.env` file).

### Testing before going live

With `PAYFAST_MODE=sandbox`, payments go to `sandbox.payfast.co.za`
instead of the live site, so you can test the full flow without moving
real money. Note: PayFast's sandbox generally expects its own sandbox
test merchant credentials for full card simulation — using your real
Merchant ID/Key against the sandbox URL will still exercise all of this
app's logic (price calculation, signature, redirect, ITN), but check
PayFast's own docs if you want to simulate a full test card payment
end-to-end.

**Testing the ITN locally:** PayFast needs to reach `notify_url` from the
public internet, so `localhost` won't work for that one step. Use a
tunnel like [ngrok](https://ngrok.com) (`ngrok http 3000`) and set
`SITE_URL` to the ngrok URL while testing locally. Once deployed to
Render, this isn't an issue — Render gives you a public URL automatically.

**Going live:** once you've tested successfully, set `PAYFAST_MODE=live`
in Render's environment variables. No code changes needed elsewhere.

### Adding order fulfilment

Right now, a confirmed payment just gets appended to `orders.log` and
logged to the console (see the `recordPaidOrder` function in
`server.js`). That's enough to not lose any orders, but you'll want to
replace or extend it with something that actually notifies you — e.g.
sending yourself an email via [Resend](https://resend.com) or Nodemailer,
or posting to a Slack webhook. The exact spot to add this is marked with
a `TODO` comment in `server.js`.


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
