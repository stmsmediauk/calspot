/**
 * Emails a coach when a player sends a booking request. Uses Resend's REST API
 * directly (no package). Branding matches supabase/email-templates. If
 * RESEND_API_KEY isn't set, nothing is sent and a warning is logged, so local
 * development and the booking itself are never blocked by email.
 */
export const FROM = "Calspot <hello@calspot.co.uk>";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

export type RequestEmail = {
  to: string;
  coachFirstName: string;
  playerName: string;
  playerEmail: string;
  playerPhone: string;
  lesson: string;
  club: string;
  when: string;
  weeks: number;
  spaces: number;
  message: string;
};

const font = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const display = `Altair, ${font}`;

function render(r: RequestEmail, site: string) {
  const link = `${site}/dashboard/requests`;
  const row = (label: string, value: string) =>
    value
      ? `<tr><td style="padding:6px 16px 6px 0;font-family:${font};font-size:13px;color:#6E6E73;vertical-align:top;white-space:nowrap;">${label}</td><td style="padding:6px 0;font-family:${font};font-size:15px;color:#0B1030;font-weight:bold;">${value}</td></tr>`
      : "";
  const contact = [
    r.playerEmail &&
      `<a href="mailto:${esc(r.playerEmail)}" style="color:#3A5CF5;">${esc(r.playerEmail)}</a>`,
    r.playerPhone && esc(r.playerPhone),
  ]
    .filter(Boolean)
    .join(" &middot; ");
  const intro = `${esc(r.playerName)} has asked to book with you. It doesn&rsquo;t reserve a court until you approve it.`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>New booking request</title>
<style>@media (max-width:620px){.wrap{width:100%!important}.pad{padding-left:24px!important;padding-right:24px!important}.h1{font-size:32px!important}}</style></head>
<body style="margin:0;padding:0;background:#F5F5F7;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#F5F5F7;">${esc(r.playerName)} wants to book ${esc(r.lesson)}. Approve or decline in your dashboard.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F5F7"><tr><td align="center">
<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
<tr><td class="pad" bgcolor="#0B1030" style="padding:20px 48px;"><img src="${site}/email/calspot-wordmark-lime@2x.png" width="140" height="41" alt="Calspot" style="display:block;border:0;width:140px;height:auto;color:#D6FD69;font-family:${font};font-size:22px;font-weight:bold;"></td></tr>
<tr><td class="pad" bgcolor="#FFFFFF" style="padding:56px 48px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td style="padding:0 0 14px;font-family:${font};font-size:11px;font-weight:bold;letter-spacing:1.8px;color:#3A5CF5;">NEW REQUEST</td></tr>
<tr><td class="h1" style="padding:0 0 20px;font-family:${display};font-size:40px;line-height:1.1;font-weight:800;color:#0B1030;">${esc(r.playerName)} wants to book.</td></tr>
<tr><td style="padding:0 0 22px;font-family:${font};font-size:16px;line-height:1.55;color:#4A4F5A;">Hi ${esc(r.coachFirstName)}, ${intro}</td></tr>
<tr><td style="padding:0 0 26px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F5F7" style="border-radius:8px;"><tr><td style="padding:18px 22px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0">
${row("Lesson", esc(r.lesson))}${row("When", esc(r.when))}${row("Where", esc(r.club))}${r.weeks > 1 ? row("Repeats", `Weekly for ${r.weeks} weeks`) : ""}${r.spaces > 1 ? row("Spaces", String(r.spaces)) : ""}${row("Contact", contact)}${row("Message", esc(r.message))}
</table></td></tr></table></td></tr>
<tr><td style="padding:4px 0 26px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#0B1030" style="border-radius:8px;"><a href="${link}" target="_blank" style="display:inline-block;padding:18px 28px;font-family:${font};font-size:13px;font-weight:bold;letter-spacing:1.2px;color:#D6FD69;text-decoration:none;border-radius:8px;">REVIEW REQUEST&nbsp;&nbsp;&rarr;</a></td></tr></table></td></tr>
<tr><td style="border-top:1px solid #E8E8ED;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:22px 0 4px;font-family:${font};font-size:13px;line-height:1.55;color:#6E6E73;">Button not working? Paste this link into your browser:</td></tr>
<tr><td style="font-family:${font};font-size:13px;word-break:break-all;"><a href="${link}" style="color:#3A5CF5;">${link}</a></td></tr>
</table></td></tr>
<tr><td class="pad" align="center" style="padding:36px 48px 44px;"><p style="margin:0 0 6px;font-family:${display};font-size:15px;font-weight:800;color:#0B1030;">Less admin. More court time.</p><p style="margin:0;font-family:${font};font-size:12px;color:#6E6E73;">Sent by Calspot &middot; <a href="${site}" style="color:#6E6E73;">calspot.co.uk</a></p></td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendRequestEmail(r: RequestEmail) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("RESEND_API_KEY not set: coach notification email skipped.");
    return;
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://calspot.co.uk").replace(/\/$/, "");
  const text = `Hi ${r.coachFirstName}, ${r.playerName} has asked to book ${r.lesson} at ${r.club} on ${r.when}. Review it: ${site}/dashboard/requests`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: r.to,
      reply_to: r.playerEmail || undefined,
      subject: `New booking request from ${r.playerName}`,
      html: render(r, site),
      text,
    }),
  });
  if (!res.ok) console.error("Resend failed", res.status, await res.text());
}
