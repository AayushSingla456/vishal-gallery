import { client } from "./data";
export async function notify(id: string) {
  const { RESEND_API_KEY, EMAIL_FROM, OWNER_EMAIL, SITE_URL } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM || !OWNER_EMAIL || !SITE_URL) return false;
  const db = client(true);
  const { data } = await db
    .from("enquiry_alerts")
    .select("attempts")
    .eq("enquiry_id", id)
    .neq("state", "sent")
    .maybeSingle();
  if (!data) return false;
  const attempts = data.attempts + 1;
  const { data: claimed } = await db
    .from("enquiry_alerts")
    .update({
      state: "sending",
      attempts,
      next_attempt_at: new Date(Date.now() + 300000).toISOString(),
    })
    .eq("enquiry_id", id)
    .eq("attempts", data.attempts)
    .neq("state", "sent")
    .lte("next_attempt_at", new Date().toISOString())
    .select()
    .maybeSingle();
  if (!claimed) return false;
  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": "lead-" + id,
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [OWNER_EMAIL],
      subject: "Vishal Gallery · New showroom enquiry",
      text:
        "A new enquiry is waiting. Sign in at " +
        SITE_URL +
        "/admin?view=enquiries",
    }),
    signal: AbortSignal.timeout(6000),
  })
    .then((r) => r.ok)
    .catch(() => false);
  await db
    .from("enquiry_alerts")
    .update(
      sent
        ? { state: "sent", sent_at: new Date().toISOString() }
        : {
            state: "failed",
            next_attempt_at: new Date(Date.now() + 600000).toISOString(),
          },
    )
    .eq("enquiry_id", id);
  return sent;
}
