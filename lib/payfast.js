// PayFast integration helper
// Docs: https://developers.payfast.co.za/docs

const crypto = require('crypto');

/**
 * PayFast builds its signature from the fields it RECEIVES, in the order they
 * appear in its attribute documentation (not alphabetical, not the order we
 * happened to add them). custom_int1-5 come before custom_str1-5.
 * buildPaymentFields() puts everything into this order before signing and
 * before the browser submits the form, so both sides agree.
 */
const FIELD_ORDER = [
  'merchant_id', 'merchant_key', 'return_url', 'cancel_url', 'notify_url',
  'name_first', 'name_last', 'email_address', 'cell_number',
  'm_payment_id', 'amount', 'item_name', 'item_description',
  'custom_int1', 'custom_int2', 'custom_int3', 'custom_int4', 'custom_int5',
  'custom_str1', 'custom_str2', 'custom_str3', 'custom_str4', 'custom_str5',
];

// PayFast's documented maximum lengths for the fields we send.
const MAX_LENGTH = {
  name_first: 100, name_last: 100, email_address: 100, cell_number: 100,
  m_payment_id: 100, item_name: 100, item_description: 255,
  custom_str1: 255, custom_str2: 255, custom_str3: 255, custom_str4: 255, custom_str5: 255,
};

/**
 * Encode like PHP's urlencode(), which is what PayFast uses to recompute the
 * signature: spaces become '+', and everything except letters, digits and
 * - _ . is percent-encoded. encodeURIComponent leaves  ! ' ( ) * ~  alone,
 * so those are encoded by hand. (A bare "(" in a value was enough to break
 * the signature.)
 */
function pfEncode(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%20/g, '+');
}

/**
 * Makes a value safe to sign AND submit: one line, tidy spacing. A line break
 * is the dangerous part — a browser silently turns "\n" into "\r\n" when it
 * posts a form, so PayFast would see different text from what was signed.
 */
function cleanValue(value) {
  return String(value)
    .replace(/\s*[\r\n]+\s*/g, ', ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Builds "key=value&key=value..." in the order given.
 * - Payment requests: blank values are left out (default).
 * - ITN callbacks from PayFast: pass { includeEmpty: true } — PayFast signs
 *   those with blank fields included, in the order received.
 * Appends the passphrase if one is set.
 */
function buildParamString(fields, passphrase, { includeEmpty = false } = {}) {
  const parts = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    if (value === '' && !includeEmpty) continue;
    parts.push(`${key}=${pfEncode(value)}`);
  }
  let paramString = parts.join('&');
  if (passphrase) {
    paramString += `&passphrase=${pfEncode(passphrase)}`;
  }
  return paramString;
}

function generateSignature(fields, passphrase, options) {
  const paramString = buildParamString(fields, passphrase, options);
  return crypto.createHash('md5').update(paramString).digest('hex');
}

/**
 * Builds the full set of fields to submit to PayFast for a payment,
 * including the signature. `fields` should NOT include merchant_id,
 * merchant_key or signature — those are added here.
 * Returns fields cleaned, blanks removed, in PayFast's documented order.
 */
function buildPaymentFields(fields) {
  // trim() guards against a stray space pasted into a Render env var
  const merchantId = (process.env.PAYFAST_MERCHANT_ID || '').trim();
  const merchantKey = (process.env.PAYFAST_MERCHANT_KEY || '').trim();
  const passphrase = (process.env.PAYFAST_PASSPHRASE || '').trim();

  if (!merchantId || !merchantKey) {
    throw new Error('PAYFAST_MERCHANT_ID / PAYFAST_MERCHANT_KEY are not set in the environment.');
  }

  const merged = { merchant_id: merchantId, merchant_key: merchantKey, ...fields };

  // Clean, enforce max lengths, and drop blanks entirely (they are neither
  // signed nor submitted, so there is nothing for the two sides to disagree on).
  const cleaned = {};
  for (const [key, raw] of Object.entries(merged)) {
    if (raw === undefined || raw === null) continue;
    let value = cleanValue(raw);
    if (MAX_LENGTH[key]) value = value.slice(0, MAX_LENGTH[key]).trim();
    if (value !== '') cleaned[key] = value;
  }

  // Documented order first, any unknown extras after.
  const ordered = {};
  for (const key of FIELD_ORDER) if (key in cleaned) ordered[key] = cleaned[key];
  for (const key of Object.keys(cleaned)) if (!(key in ordered)) ordered[key] = cleaned[key];

  const signature = generateSignature(ordered, passphrase);
  return { ...ordered, signature };
}

function isSandbox() {
  return (process.env.PAYFAST_MODE || 'sandbox').trim().toLowerCase() !== 'live';
}

function paymentUrl() {
  return isSandbox()
    ? 'https://sandbox.payfast.co.za/eng/process'
    : 'https://www.payfast.co.za/eng/process';
}

module.exports = {
  FIELD_ORDER,
  pfEncode,
  cleanValue,
  buildParamString,
  generateSignature,
  buildPaymentFields,
  isSandbox,
  paymentUrl,
};
