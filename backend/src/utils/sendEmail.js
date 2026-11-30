// Sends the 6-digit code to a user by email (FR-1.2 sign-up, FR-1.5 password reset).
//
// Three ways, tried in this order (settings in backend/.env):
//   1. BREVO_API_KEY set  -> Brevo's web API (HTTPS). Works on every host, including
//                            Railway / Render, which block normal email (SMTP) on cheap plans.
//   2. SMTP_USER set      -> Gmail SMTP with nodemailer. Fine on your laptop.
//   3. neither            -> PRINTS the code in the server terminal.
// If sending fails, the code is printed too, so nobody is ever stuck.
const nodemailer = require('nodemailer');

const OTP_MINUTES = 10;
const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

// MAIL_FROM = 'Campus Store <you@gmail.com>'  ->  { name: 'Campus Store', email: 'you@gmail.com' }
function senderFromEnv() {
  const from = process.env.MAIL_FROM || '';
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  if (match) return { name: match[1] || 'Campus Store', email: match[2].trim() };
  return { name: 'Campus Store', email: from.trim() || process.env.SMTP_USER || '' };
}

// Brevo: one POST request. The sender email must be verified in Brevo (Senders page).
async function sendWithBrevo(toEmail, { subject, html }) {
  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: senderFromEnv(),
      to: [{ email: toEmail }],
      subject,
      htmlContent: html, // Brevo takes ONE body type per email: we send the designed (HTML) one
    }),
    signal: AbortSignal.timeout(10000), // give up after 10 s
  });
  if (res.status !== 201) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.message || `Brevo answered ${res.status}`);
    err.code = data.code || `HTTP_${res.status}`;
    throw err;
  }
}

// The "transporter" is nodemailer's connection to the mail server. Made once, then reused.
let transporter = null;

function emailIsConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465, // 465 = encrypted from the start (SSL); 587 = upgrades with STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      // Give up after 10 s (instead of 2 minutes), so the app never waits too long.
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });
  }
  return transporter;
}

// The email itself: subject + plain text + a simple branded HTML version.
function buildOtpEmail(code, purpose = 'verify') {
  const reset = purpose === 'reset';
  const subject = reset ? `${code} is your Campus Store password reset code` : `${code} is your Campus Store verification code`;
  const intro = reset
    ? 'Someone (hopefully you) asked to reset your Campus Store password. Enter this code in the app to choose a new password:'
    : 'Welcome to Campus Store! Enter this code in the app to verify your email:';
  const ignore = reset
    ? "If you didn't ask for this, you can ignore this email. Your password stays the same."
    : "If you didn't create an account, you can ignore this email.";

  const text = `${intro}\n\n${code}\n\nThe code is valid for ${OTP_MINUTES} minutes.\n\n${ignore}\n\n- Campus Store`;

  // Inline styles: email apps ignore <style> blocks and external CSS.
  const html = `
  <div style="background:#F7F5EE;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#10241C">
    <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E0D5;border-radius:18px;overflow:hidden">
      <div style="background:#0B3D2E;padding:20px 28px">
        <span style="font-size:22px;font-weight:bold;color:#FFFFFF">campus</span><span style="font-size:22px;font-weight:bold;color:#9BD41F">store</span>
      </div>
      <div style="padding:28px">
        <p style="margin:0 0 18px;font-size:16px;line-height:1.5">${intro}</p>
        <div style="font-size:34px;font-weight:bold;letter-spacing:10px;text-align:center;background:#EEF6D9;color:#0B3D2E;border-radius:12px;padding:16px 0">${code}</div>
        <p style="margin:18px 0 0;font-size:14px;color:#4F5F57">The code is valid for ${OTP_MINUTES} minutes. Never share it with anyone.</p>
        <p style="margin:12px 0 0;font-size:14px;color:#4F5F57">${ignore}</p>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

function printCode(toEmail, code, purpose) {
  console.log('');
  console.log('==============================================');
  console.log(`  ${purpose === 'reset' ? 'PASSWORD RESET code' : 'OTP'} for ${toEmail}: ${code}`);
  console.log(`  (valid for ${OTP_MINUTES} minutes)`);
  console.log('==============================================');
  console.log('');
}

// purpose: 'verify' (new account) or 'reset' (forgot password)
async function sendOtpEmail(toEmail, code, purpose = 'verify') {
  const useBrevo = Boolean(process.env.BREVO_API_KEY);
  if (!useBrevo && !emailIsConfigured()) {
    printCode(toEmail, code, purpose); // no email settings yet: terminal only
    return;
  }
  const what = purpose === 'reset' ? 'reset' : 'verification';
  try {
    const { subject, text, html } = buildOtpEmail(code, purpose);
    if (useBrevo) {
      await sendWithBrevo(toEmail, { subject, html });
      console.log(`Email with a ${what} code sent to ${toEmail} (Brevo)`);
    } else {
      await getTransporter().sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to: toEmail,
        subject,
        text,
        html,
      });
      console.log(`Email with a ${what} code sent to ${toEmail} (Gmail SMTP)`);
    }
  } catch (err) {
    // Wrong key, sender not verified, no internet... Don't leave the user stuck: print the code.
    const hint = useBrevo
      ? 'Check BREVO_API_KEY and that the MAIL_FROM address is a verified sender in Brevo.'
      : 'Check SMTP_USER / SMTP_PASS in .env.';
    console.error(`Could not send the email (${err.code || 'error'}: ${err.message}). ${hint}`);
    printCode(toEmail, code, purpose);
  }
}

module.exports = { sendOtpEmail, buildOtpEmail, senderFromEnv };
