import nodemailer from "nodemailer";

/**
 * Contact-form delivery.
 *
 * Messages are always stored by the caller, so nothing is ever lost. Email is
 * sent on top of that when SMTP is configured — set SMTP_HOST, SMTP_USER and
 * SMTP_PASS (see .env.example). Without them the form still works and the
 * message shows up in the dashboard inbox.
 */
const HOST = process.env.SMTP_HOST;
const USER = process.env.SMTP_USER;
const PASS = process.env.SMTP_PASS;
const PORT = Number(process.env.SMTP_PORT) || 587;

export const mailConfigured = Boolean(HOST && USER && PASS);

let transport = null;
if (mailConfigured) {
  transport = nodemailer.createTransport({
    host: HOST,
    port: PORT,
    secure: PORT === 465,
    auth: { user: USER, pass: PASS }
  });
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Resolves { sent, error }. Never throws — a mail failure must not lose the message. */
export async function sendContactEmail({ to, name, email, message }) {
  if (!transport) return { sent: false, error: "smtp not configured" };
  try {
    await transport.sendMail({
      from: `"${name} via mohammadtaqi.com" <${USER}>`,
      to,
      replyTo: email,
      subject: `Portfolio message from ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
      html: `<p><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(email)}&gt; wrote:</p>
<p style="white-space:pre-wrap">${escapeHtml(message)}</p>`
    });
    return { sent: true };
  } catch (err) {
    console.error("[hosh-api] contact email failed:", err.message);
    return { sent: false, error: err.message };
  }
}
