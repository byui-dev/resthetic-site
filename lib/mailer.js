// Resend email helper
// Docs: https://resend.com/docs/api-reference/emails/send-email

const RESEND_API_URL = 'https://api.resend.com/emails';

/**
 * Sends the contact form submission as an email via Resend's API.
 * Throws if the API key / destination address aren't configured, or if
 * Resend itself returns an error — the caller (server.js) is responsible
 * for catching that and responding to the browser appropriately.
 */
async function sendContactEmail({ name, email, phone, message }) {
  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL;
  // Resend requires the "from" address to be on a domain you've verified
  // with them. Until Resthetic has its own domain verified in Resend,
  // this falls back to Resend's own onboarding@resend.dev sender, which
  // works out of the box with no domain setup.
  const fromEmail = process.env.CONTACT_FROM_EMAIL || 'Resthetic Home Decor <onboarding@resend.dev>';

  if (!apiKey || !toEmail) {
    throw new Error('RESEND_API_KEY / CONTACT_TO_EMAIL are not set in the environment.');
  }

  const body = {
    from: fromEmail,
    to: [toEmail],
    // Replying to the notification email goes straight back to the
    // customer, not to Resend or the site's own address.
    reply_to: email,
    subject: `New enquiry from ${name} — Resthetic website`,
    text: [
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || 'Not provided'}`,
      '',
      'Message:',
      message,
    ].join('\n'),
  };

  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    // Don't let a Resend outage hang the request indefinitely.
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }

  return res.json();
}

module.exports = { sendContactEmail };
