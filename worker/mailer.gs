/**
 * Gift Tree mailer: sends gift alerts from no-reply@aarnavk.co.in through your Gmail.
 * Runs as a Google Apps Script web app under your Google account (free, about 100 emails a day).
 * Only the lab API can use it: every request must carry SECRET (the same value is saved in the
 * Cloudflare Worker as MAILER_SECRET). Never put the real secret in this public repo.
 */
const SECRET = 'PASTE_THE_SECRET_HERE';
const FROM = 'no-reply@aarnavk.co.in';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return out({ ok: false, error: 'forbidden' });
    const to = String(d.to || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return out({ ok: false, error: 'bad recipient' });
    const opts = { htmlBody: String(d.html || ''), name: String(d.fromName || "Aarnav's Lab").slice(0, 60) };
    if (GmailApp.getAliases().indexOf(FROM) !== -1) opts.from = FROM; // the "Send mail as" address
    GmailApp.sendEmail(to, String(d.subject || '').slice(0, 200), String(d.text || ''), opts);
    return out({ ok: true, from: opts.from || 'your Gmail address', left: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor: it asks for permission and emails you a test. */
function testSend() {
  const me = Session.getActiveUser().getEmail();
  const hasAlias = GmailApp.getAliases().indexOf(FROM) !== -1;
  GmailApp.sendEmail(me, 'Gift Tree mailer works 🎄', 'This test was sent ' + (hasAlias ? 'from ' + FROM : 'from your Gmail (no-reply alias not found in Gmail "Send mail as")') + '.',
    hasAlias ? { from: FROM, name: "Aarnav's Lab" } : { name: "Aarnav's Lab" });
  Logger.log(hasAlias ? 'Sent from ' + FROM : 'Alias not found: add no-reply@aarnavk.co.in in Gmail > Settings > Accounts > Send mail as');
}
