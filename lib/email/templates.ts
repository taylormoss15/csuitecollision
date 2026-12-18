/**
 * Email copy. Plain, short, one link each. Edit the words freely; keep the
 * `name` values stable because the activity log and reports group by them.
 */
export type EmailTemplate =
  | { name: "magic_link"; firstName: string; link: string }
  | { name: "welcome"; firstName: string; businessName: string; link: string }
  | { name: "invite"; firstName: string; inviterName: string; businessName: string; role: string; email: string; link: string }
  | { name: "connect_request"; inviterName: string; businessName: string; systemName: string; link: string }
  | { name: "score_ready"; firstName: string; businessName: string; link: string }
  | { name: "trial_started"; firstName: string; planName: string; trialLabel: string; firstChargeOn: string; reminderOn: string; amount: string; link: string }
  | { name: "bill_reminder"; firstName: string; planName: string; trialLabel: string; firstChargeOn: string; amount: string; link: string }
  | { name: "trial_canceled"; firstName: string; planName: string }
  | { name: "partner_call_request"; name_: string; email: string; businessName: string }
  | { name: "setup_call_request"; name_: string; email: string; businessName: string; systemName: string }
  /** Written (from a preset) by C Suite staff in the admin console; sent as typed. */
  | { name: "staff_message"; subject: string; body: string };

const sign = "\n\nC Suite Collision";

export function renderEmail(t: EmailTemplate): { subject: string; text: string; html: string } {
  let subject: string;
  let text: string;
  switch (t.name) {
    case "magic_link":
      subject = "Your C Suite Collision sign-in link";
      text = `Hi ${t.firstName},\n\nClick to sign in. The link works once and expires in 30 minutes.\n\n${t.link}\n\nIf you didn't ask for this, you can ignore it.${sign}`;
      break;
    case "welcome":
      subject = `Welcome to C Suite Collision, ${t.firstName}`;
      text = `Hi ${t.firstName},\n\nYou've started setting up ${t.businessName}. You can pick up where you left off from any device with this link:\n\n${t.link}\n\nThere's no password. Whenever you need to sign in, we email you a link like this one.${sign}`;
      break;
    case "invite":
      subject = `${t.inviterName} added you to ${t.businessName} on C Suite Collision`;
      text = `Hi ${t.firstName},\n\n${t.inviterName} added you to ${t.businessName} as ${t.role}. You'll see your own numbers and nothing you don't need.\n\nYour username: ${t.email}\nSign in with one click (no password):\n\n${t.link}\n\nThe link works for 7 days. After that, request a new one on the sign-in page any time.${sign}`;
      break;
    case "connect_request":
      subject = `Can you connect ${t.systemName} for ${t.businessName}?`;
      text = `Hi,\n\n${t.inviterName} at ${t.businessName} asked you to connect ${t.systemName} to C Suite Collision. It takes a couple of minutes and you never share a password with us.\n\n${t.link}\n\nThe link opens just this one connection and works for 7 days.${sign}`;
      break;
    case "score_ready":
      subject = `${t.businessName}: your score is ready`;
      text = `Hi ${t.firstName},\n\nWe've finished crunching your numbers. See where you really rank, next to your guesses, and where the money is leaking:\n\n${t.link}${sign}`;
      break;
    case "trial_started":
      subject = `Your ${t.trialLabel} of ${t.planName} ${plural(t.trialLabel) ? "have" : "has"} started`;
      text = `Hi ${t.firstName},\n\nYour ${t.trialLabel} of ${t.planName} ${plural(t.trialLabel) ? "are" : "is"} on. Nothing is charged today.\n\n- ${t.reminderOn}: we email you a reminder\n- ${t.firstChargeOn}: first charge of ${t.amount}, unless you cancel\n\nCancel any time in one click:\n${t.link}${sign}`;
      break;
    case "bill_reminder":
      subject = `Reminder: your first ${t.planName} bill is on ${t.firstChargeOn}`;
      text = `Hi ${t.firstName},\n\nYour ${t.trialLabel} ${plural(t.trialLabel) ? "end" : "ends"} soon. On ${t.firstChargeOn} we'll charge ${t.amount}. To keep going, do nothing. To cancel, it's one click:\n\n${t.link}${sign}`;
      break;
    case "trial_canceled":
      subject = `Your ${t.planName} plan is canceled`;
      text = `Hi ${t.firstName},\n\nYou've canceled ${t.planName}. You won't be charged. Your free scorecard stays on.${sign}`;
      break;
    case "partner_call_request":
      subject = `Partner call request: ${t.businessName}`;
      text = `${t.name_} (${t.email}) from ${t.businessName} wants to set up a partner account. Book a call.`;
      break;
    case "setup_call_request":
      subject = `Setup help request: ${t.systemName} for ${t.businessName}`;
      text = `${t.name_} (${t.email}) at ${t.businessName} picked "${t.systemName}", which we set up by hand. Reach out to book the onboarding call.`;
      break;
    case "staff_message":
      subject = t.subject;
      text = t.body;
      break;
  }
  const html = `<div style="font-family:-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.55;color:#101110;max-width:560px">${escapeHtml(text)
    .replace(/(https?:\/\/\S+)/g, '<a href="$1" style="color:#306b20">$1</a>')
    .replace(/\n/g, "<br>")}</div>`;
  return { subject, text, html };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const plural = (label: string) => /months/.test(label);
