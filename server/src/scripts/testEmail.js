// Check that the site can send email:  npm run email:test -- you@example.com
// Uses the same settings as the live site (SMTP_URL, EMAIL_FROM), so run it where those are set.
const nodemailer = require('nodemailer');
const config = require('../config');

async function main() {
  const to = process.argv[2];
  if (!to || !to.includes('@')) {
    console.error('Usage: npm run email:test -- you@example.com');
    process.exit(1);
  }
  if (!config.email.smtpUrl) {
    console.error('[email] SMTP_URL is not set, so the site cannot send email. Emails (including password reset links) are only printed in the server log.');
    process.exit(1);
  }
  const transport = nodemailer.createTransport(config.email.smtpUrl);
  console.log(`[email] Connecting to ${new URL(config.email.smtpUrl).host}…`);
  await transport.verify();
  console.log('[email] Logged in to the mail server.');
  const info = await transport.sendMail({
    from: config.email.from,
    to,
    subject: `${config.appName} test email`,
    text: `This is a test from ${config.appName}. If you can read it, password reset and sign-up emails will work too.\n\nSent from: ${config.email.from}\nLinks point to: ${config.clientUrl}`,
  });
  console.log(`[email] Sent to ${to} from ${config.email.from} (${info.response || info.messageId}). Check the inbox and the spam folder.`);
}

main().catch((err) => {
  console.error('[email] failed:', err.message);
  if (/auth|535|credential/i.test(err.message)) console.error('[email] The username or password (API key) in SMTP_URL was refused.');
  if (/domain|sender|from|550|553/i.test(err.message)) console.error('[email] The mail service may not have verified the domain in EMAIL_FROM yet.');
  process.exit(1);
});
