// Runs inside the author's Google account (script.google.com), deployed as a web app
// with "Execute as: Me" and "Who has access: Anyone".
// Receives the website's contact form and emails it to that same account's Gmail,
// so no address needs to be written in this public file.

function doPost(e) {
  const p = (e && e.parameter) || {};
  const clean = (v, max) => String(v || '').trim().slice(0, max);
  const line = (v, max) => clean(v, max).replace(/\s+/g, ' ');
  if (p.website) return reply({ ok: true }); // hidden field: only bots fill it in

  const name = line(p.name, 100);
  const email = line(p.email, 200);
  const subject = line(p.subject, 150) || 'New note';
  const message = clean(p.message, 5000);
  if (!name || !message || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return reply({ ok: false });

  try {
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      replyTo: email,
      subject: '[Website] ' + subject,
      body: 'From: ' + name + ' <' + email + '>\n\n' + message,
    });
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false });
  }
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
