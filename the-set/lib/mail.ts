import 'server-only';
import nodemailer from 'nodemailer';
import type { Letter } from './letter';

/**
 * EMAIL_USER, EMAIL_PASS and TO_EMAIL come from the environment (see .env.example). Gmail is used unless SMTP_HOST names
 * another server. The tests point SMTP_HOST at a fake server on this computer, so they never send real mail.
 */
export async function sendLetter({ name, email, message, kind }: Letter) {
  const { EMAIL_USER: user, EMAIL_PASS: pass, TO_EMAIL: to, SMTP_HOST: host, SMTP_PORT } = process.env;
  if (!user || !pass || !to) throw Object.assign(new Error('Mail is not set up'), { code: 'NOT_SET_UP' });

  const port = Number(SMTP_PORT) || 465, local = host === '127.0.0.1';
  const transport = nodemailer.createTransport({
    ...(host ? { host, port, secure: port === 465, requireTLS: !local } : { service: 'gmail' }),
    auth: { user, pass }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000, disableFileAccess: true, disableUrlAccess: true,
  });
  try {
    await transport.sendMail({
      from: { name: 'Portfolio letter', address: user }, to, replyTo: { name, address: email },
      subject: `Letter from ${name}${kind ? ` (${kind})` : ''}`,
      text: `${message}\n\n--\n${name}\n${email}${kind ? `\nAbout: ${kind}` : ''}\n\nSent from the form on your portfolio. Press Reply to answer ${name}.`,
    });
  } finally { transport.close(); }
}
