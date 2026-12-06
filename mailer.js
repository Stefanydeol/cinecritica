// E-mail da recuperação de senha. Com SMTP_HOST no .env envia de verdade;
// sem ele, o conteúdo (com o link) é impresso no terminal do servidor.
let transport;

async function sendMail({ to, subject, text }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST) return console.log(`\n── E-mail (SMTP não configurado) ──\nPara: ${to}\nAssunto: ${subject}\n\n${text}\n`);

  const port = Number(SMTP_PORT) || 587;
  transport ??= require('nodemailer').createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: SMTP_FROM || SMTP_USER, to, subject, text });
}

module.exports = { sendMail };
