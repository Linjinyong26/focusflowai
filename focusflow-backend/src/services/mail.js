// 寄信：未設定 SMTP 時，內容只會印在伺服器日誌（開發測試用）
async function sendMail(to, subject, text) {
  if (!process.env.SMTP_HOST) { console.log(`[MAIL 未設定 SMTP]\nTo: ${to}\nSubject: ${subject}\n${text}`); return; }
  const nodemailer = require('nodemailer');
  const port = +process.env.SMTP_PORT || 587;
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
}
module.exports = { sendMail };
