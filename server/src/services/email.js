const nodemailer = require('nodemailer');
const config = require('../config');

let transport;

// Say loudly at start-up if the live site has no way to send email.
if (config.env === 'production' && !config.email.smtpUrl) {
  console.warn('[email] WARNING: SMTP_URL is not set, so no emails are being sent. Password reset and sign-up links are only printed in this log.');
}
const outbox = []; // last emails sent, for tests and local development

function getTransport() {
  if (transport) return transport;
  transport = config.email.smtpUrl
    ? nodemailer.createTransport(config.email.smtpUrl)
    : nodemailer.createTransport({ jsonTransport: true });
  return transport;
}

async function send({ to, subject, text, html }) {
  const message = { from: config.email.from, to, subject, text, html };
  outbox.push(message);
  if (outbox.length > 50) outbox.shift();

  if (!config.email.smtpUrl) {
    if (!config.isTest) {
      console.log(`\n[email] To: ${to}\n[email] Subject: ${subject}\n${text}\n`);
    }
    return;
  }
  await getTransport().sendMail(message);
}

function layout(title, bodyHtml) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#121A33">
  <h2 style="color:#3B45D6;margin-bottom:8px">${config.appName}</h2>
  <h3 style="margin-top:0">${title}</h3>
  ${bodyHtml}
  <p style="color:#4A5170;font-size:13px;margin-top:32px">If you didn't ask for this, you can ignore this email.</p>
</div>`;
}

function button(href, label) {
  return `<p><a href="${href}" style="display:inline-block;background:#3B45D6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${label}</a></p>`;
}

async function sendVerifyEmail(user, token) {
  const link = `${config.clientUrl}/verify?token=${token}`;
  await send({
    to: user.email,
    subject: `Confirm your email for ${config.appName}`,
    text: `Hi ${user.firstName},\n\nConfirm your email to finish joining ${config.appName}:\n${link}\n\nThis link lasts ${config.verifyTokenHours} hours.`,
    html: layout(
      `Hi ${user.firstName}, confirm your email`,
      `<p>One click and you're in.</p>${button(link, 'Confirm my email')}<p style="font-size:13px">This link lasts ${config.verifyTokenHours} hours.</p>`
    ),
  });
}

async function sendResetEmail(user, token) {
  const link = `${config.clientUrl}/reset?token=${token}`;
  await send({
    to: user.email,
    subject: `Reset your ${config.appName} password`,
    text: `Hi ${user.firstName},\n\nReset your password here:\n${link}\n\nThis link lasts ${config.resetTokenMinutes} minutes.`,
    html: layout(
      'Reset your password',
      `${button(link, 'Choose a new password')}<p style="font-size:13px">This link lasts ${config.resetTokenMinutes} minutes.</p>`
    ),
  });
}

async function sendAlreadyRegisteredEmail(user) {
  const link = `${config.clientUrl}/login`;
  await send({
    to: user.email,
    subject: `You already have a ${config.appName} account`,
    text: `Hi ${user.firstName},\n\nSomeone tried to sign up with this email, but you already have an account. Log in here: ${link}\nForgot your password? Use "Forgot password" on that page.`,
    html: layout(
      'You already have an account',
      `<p>Someone tried to sign up with this email. If it was you, just log in.</p>${button(link, 'Log in')}`
    ),
  });
}

module.exports = { send, sendVerifyEmail, sendResetEmail, sendAlreadyRegisteredEmail, outbox };
