// Resthetic Home Decor — server
// Serves the static site and handles PayFast payment creation + the
// PayFast ITN (Instant Transaction Notification) webhook.

require('dotenv').config();

const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const payfast = require('./lib/payfast');
const mailer = require('./lib/mailer');
const catalog = require('./data/catalog.json');

const app = express();
const PORT = process.env.PORT || 3000;

// PayFast's ITN posts application/x-www-form-urlencoded data.
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use(express.static(path.join(__dirname), { extensions: ['html'] }));

// Base URL used to build return_url / cancel_url / notify_url.
// Set SITE_URL in your environment (e.g. https://resthetic-site.onrender.com).
// Falls back to the incoming request's own host, which works fine once deployed.
function siteUrl(req) {
  return process.env.SITE_URL || `${req.protocol}://${req.get('host')}`;
}

/**
 * Create a PayFast payment.
 * Body: { productId, qty, zoneKey, customer: { name, email, phone, address } }
 * Responds with { actionUrl, fields } — the client builds a hidden form
 * from `fields` and POSTs it to `actionUrl` to hand off to PayFast.
 */
app.post('/api/create-payment', (req, res) => {
  try {
    const { productId, qty, zoneKey, customer } = req.body || {};

    const product = catalog.products[productId];
    if (!product) {
      return res.status(400).json({ error: 'Unknown product.' });
    }

    const quantity = Math.max(1, parseInt(qty, 10) || 1);

    const zone = catalog.deliveryZones[zoneKey];
    if (!zone) {
      return res.status(400).json({ error: 'Unknown delivery zone.' });
    }

    if (!customer || !customer.name || !customer.email || !customer.address) {
      return res.status(400).json({ error: 'Missing customer details.' });
    }

    // Price is calculated here, server-side, from the catalog —
    // never trust a total sent from the browser.
    const subtotal = product.price * quantity;
    const amount = (subtotal + zone.price).toFixed(2);

    const orderId = crypto.randomUUID();
    const base = siteUrl(req);

    const nameParts = String(customer.name).trim().split(/\s+/);
    const nameFirst = nameParts[0] || customer.name;
    const nameLast = nameParts.slice(1).join(' ') || '';

    const fields = payfast.buildPaymentFields({
      return_url: `${base}/thankyou.html?order=${orderId}`,
      cancel_url: `${base}/order.html?cancelled=1`,
      notify_url: `${base}/api/payfast-notify`,
      name_first: nameFirst,
      name_last: nameLast,
      email_address: customer.email,
      m_payment_id: orderId,
      amount,
      item_name: `${product.name} x${quantity}`,
      item_description: `Resthetic Home Decor - ${product.category}`,
      custom_str1: customer.email,
      custom_str2: productId,
      custom_str3: zoneKey,
      custom_str4: customer.phone || '',
      custom_str5: customer.address,
      custom_int1: quantity,
    });

    res.json({ actionUrl: payfast.paymentUrl(), fields });
  } catch (err) {
    console.error('create-payment error:', err.message);
    res.status(500).json({ error: 'Could not create payment.' });
  }
});

/**
 * PayFast ITN webhook. PayFast calls this server-to-server after a
 * payment attempt to confirm the real outcome — this is the only source
 * of truth for whether an order was actually paid, never the return_url
 * redirect on its own.
 */
app.post('/api/payfast-notify', async (req, res) => {
  // Acknowledge receipt quickly; PayFast just needs a 200.
  res.sendStatus(200);

  try {
    const received = { ...req.body };
    const receivedSignature = received.signature;
    delete received.signature;

    const passphrase = (process.env.PAYFAST_PASSPHRASE || '').trim();
    // PayFast signs its callbacks with every field in the order received,
    // blank ones included — unlike payment requests, which skip blanks.
    const expectedSignature = payfast.generateSignature(received, passphrase, { includeEmpty: true });

    if (receivedSignature !== expectedSignature) {
      console.warn('PayFast ITN: signature mismatch, ignoring.', { orderId: received.m_payment_id });
      return;
    }

    // Server-to-server confirmation with PayFast itself.
    const validateHost = payfast.isSandbox() ? 'sandbox.payfast.co.za' : 'www.payfast.co.za';
    const validateBody = new URLSearchParams({ ...received, signature: receivedSignature }).toString();

    const validateResponse = await fetch(`https://${validateHost}/eng/query/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: validateBody,
    });
    const validateText = (await validateResponse.text()).trim();

    if (validateText !== 'VALID') {
      console.warn('PayFast ITN: PayFast did not confirm this notification as VALID.', {
        orderId: received.m_payment_id,
        validateText,
      });
      return;
    }

    // Re-derive the expected amount from the catalog and compare —
    // guards against a tampered amount ever being trusted.
    const product = catalog.products[received.custom_str2];
    const zone = catalog.deliveryZones[received.custom_str3];
    const qty = parseInt(received.custom_int1, 10) || 1;

    if (product && zone) {
      const expectedAmount = (product.price * qty + zone.price).toFixed(2);
      if (Number(received.amount_gross).toFixed(2) !== expectedAmount) {
        console.warn('PayFast ITN: amount mismatch — possible tampering.', {
          orderId: received.m_payment_id,
          expectedAmount,
          received: received.amount_gross,
        });
        return;
      }
    }

    if (received.payment_status === 'COMPLETE') {
      recordPaidOrder(received, product, zone, qty);
    } else {
      console.log('PayFast ITN: payment not complete.', {
        orderId: received.m_payment_id,
        status: received.payment_status,
      });
    }
  } catch (err) {
    console.error('PayFast ITN handling error:', err.message);
  }
});

/**
 * Whatever you want to happen once a payment is confirmed paid.
 * Right now this just appends a line to orders.log so nothing is lost.
 * Swap in real order fulfilment here — e.g. send yourself an email via
 * Resend/Nodemailer, write to a database, push to a Slack channel, etc.
 */
function recordPaidOrder(received, product, zone, qty) {
  const order = {
    orderId: received.m_payment_id,
    paidAt: new Date().toISOString(),
    product: product ? product.name : received.custom_str2,
    quantity: qty,
    deliveryZone: zone ? zone.label : received.custom_str3,
    customerEmail: received.custom_str1,
    customerPhone: received.custom_str4,
    customerAddress: received.custom_str5,
    amount: received.amount_gross,
  };

  console.log('PayFast ITN: payment confirmed.', order);

  try {
    fs.appendFileSync(
      path.join(__dirname, 'orders.log'),
      JSON.stringify(order) + '\n'
    );
  } catch (err) {
    console.error('Could not write orders.log:', err.message);
  }

  // TODO: send yourself a notification email here, e.g.:
  // await sendOrderEmail(order);
}

/**
 * Contact form submission. Sends an email via Resend to CONTACT_TO_EMAIL.
 * `company` is a honeypot field — it's hidden from real visitors via CSS,
 * so anything that fills it in is almost certainly a bot. We respond as
 * if it succeeded (so the bot doesn't learn anything useful) but skip
 * actually sending the email.
 */
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, message, company } = req.body || {};

    if (company) {
      return res.json({ ok: true });
    }

    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Please fill in your name, email, and message.' });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    await mailer.sendContactEmail({ name, email, phone, message });
    res.json({ ok: true });
  } catch (err) {
    console.error('contact form error:', err.message);
    res.status(500).json({
      error: 'Could not send your message right now. Please try again, or reach out via WhatsApp instead.',
    });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Resthetic site running on http://localhost:${PORT}`);
  console.log(`PayFast mode: ${payfast.isSandbox() ? 'SANDBOX' : 'LIVE'}`);
});
