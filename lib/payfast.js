// PayFast integration helper
// Docs: https://developers.payfast.co.za/docs

const crypto = require('crypto');

/**
 * PayFast requires field values to be URL-encoded the way PHP's urlencode()
 * does it (spaces become '+', not '%20'). encodeURIComponent gives us
 * %20 for spaces and doesn't touch a few characters PHP does encode,
 * so we normalise both.
 */
function pfEncode(value) {
  return encodeURIComponent(String(value).trim())
    .replace(/%20/g, '+')
    .replace(/'/g, '%27');
}

/**
 * Builds the pipe-delimited "key=value&key=value..." string PayFast expects,
 * in the exact order the fields were added (insertion order of the object),
 * skipping empty values, and appends the passphrase if one is set.
 */
function buildParamString(fields, passphrase) {
  const parts = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${key}=${pfEncode(value)}`);
  }
  let paramString = parts.join('&');
  if (passphrase) {
    paramString += `&passphrase=${pfEncode(passphrase)}`;
  }
  return paramString;
}

function generateSignature(fields, passphrase) {
  const paramString = buildParamString(fields, passphrase);
  return crypto.createHash('md5').update(paramString).digest('hex');
}

/**
 * Builds the full set of fields to submit to PayFast for a payment,
 * including the signature. `fields` should NOT include merchant_id,
 * merchant_key or signature — those are added here.
 */
function buildPaymentFields(fields) {
  const merchantId = process.env.PAYFAST_MERCHANT_ID;
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY;
  const passphrase = process.env.PAYFAST_PASSPHRASE || '';

  if (!merchantId || !merchantKey) {
    throw new Error('PAYFAST_MERCHANT_ID / PAYFAST_MERCHANT_KEY are not set in the environment.');
  }

  const allFields = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    ...fields,
  };

  const signature = generateSignature(allFields, passphrase);

  return { ...allFields, signature };
}

function isSandbox() {
  return (process.env.PAYFAST_MODE || 'sandbox').toLowerCase() !== 'live';
}

function paymentUrl() {
  return isSandbox()
    ? 'https://sandbox.payfast.co.za/eng/process'
    : 'https://www.payfast.co.za/eng/process';
}

module.exports = {
  pfEncode,
  buildParamString,
  generateSignature,
  buildPaymentFields,
  isSandbox,
  paymentUrl,
};
