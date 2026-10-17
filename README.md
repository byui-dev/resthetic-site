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
├── lib/mailer.js          Resend email helper for the contact form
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
- **Contact form** — live: submissions email you via Resend (see the
  "Contact form email (Resend)" section below for setup and how it works).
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

## Contact form email (Resend)

The contact form on `contact.html` sends real emails via
[Resend](https://resend.com) — no form service, no manual checking of a
spreadsheet. Here's how it works and what's needed to finish turning it on.

### How it works

1. The customer fills in the form and clicks **Send message**.
2. The browser sends the fields to `POST /api/contact` on the server.
3. The server checks a hidden **honeypot** field first — a form field real
   visitors never see (it's positioned off-screen with CSS and skipped in
   tab order), but bots that auto-fill every field they find often trip
   it. If it's filled in, the server pretends the message sent
   successfully but silently drops it — no email, no error, so the bot
   doesn't learn anything useful.
4. The server validates that name, email, and message are present and
   that the email looks like a real address.
5. It calls `lib/mailer.js`, which sends the message via Resend's API to
   whatever address is set in `CONTACT_TO_EMAIL`.
6. The page shows a real success message only once the server confirms
   the email actually sent — not just because the browser submitted the
   form.

### Environment variables

Add these to `.env` (already present as blank placeholders) and to
Render's Environment tab once deployed:

| Variable | What it is |
|---|---|
| `RESEND_API_KEY` | From your Resend account, after signing up at resend.com (free tier is plenty for a contact form) |
| `CONTACT_TO_EMAIL` | The address messages should be delivered to |
| `CONTACT_FROM_EMAIL` | Optional — leave blank for now (see note below) |

### About the "from" address

Resend requires the address email is sent *from* to be on a domain you've
verified with them — you can't just send from any address. Since
Resthetic doesn't have its own domain yet, `lib/mailer.js` falls back to
Resend's own `onboarding@resend.dev` sender, which works immediately with
no setup. Once you buy a domain and verify it in Resend's dashboard, set
`CONTACT_FROM_EMAIL` to something like
`Resthetic Home Decor <hello@resthetichomedecor.co.za>` for a more
professional sender address — no other code changes needed.

Either way, replying directly to a notification email goes straight back
to the customer who submitted the form (via the `reply_to` field), not to
Resend or to the from-address.

### Testing

With `RESEND_API_KEY` / `CONTACT_TO_EMAIL` unset, submitting the form
fails immediately with a clear error rather than hanging — useful for
confirming the wiring before you've signed up for Resend. Once both are
set, submit the form for real and check the destination inbox (and its
spam folder, the first few times).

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

### If PayFast shows "Generated signature does not match submitted signature"

PayFast recomputes the signature from the fields it receives, so any
difference between what the server signed and what the browser posts causes
this error. `lib/payfast.js` guards against the usual causes:

- **Encoding:** values are encoded like PHP's `urlencode()` (so `( ) ! * ~`
  are escaped). `encodeURIComponent` alone is not enough.
- **Line breaks:** a browser turns `\n` into `\r\n` when it posts a form, so
  every value is collapsed to a single line before signing and submitting
  (an address typed on several lines becomes "Street, Suburb, 2790").
- **Field order:** fields are sorted into PayFast's documented order
  (`custom_int` before `custom_str`) before signing and posting.
- **Blank fields:** blanks are removed entirely for payment requests, but
  *included* when verifying PayFast's own confirmation callback (ITN).
- **Passphrase:** `PAYFAST_PASSPHRASE` in Render must exactly match the one in
  the PayFast dashboard (Settings > Integration), or both be empty. Stray
  spaces are trimmed automatically.

To debug a new case, open DevTools > Network, click the `process` request,
and read Payload > "view source" to see exactly what was posted.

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
