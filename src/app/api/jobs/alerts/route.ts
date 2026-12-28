import { client } from "@/lib/server/data";
import { notify } from "@/lib/server/mail";
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  const { data } = await client(true)
    .from("enquiry_alerts")
    .select("enquiry_id")
    .neq("state", "sent")
    .lte("next_attempt_at", new Date().toISOString())
    .order("next_attempt_at")
    .limit(10)
    .throwOnError();
  const sent = await Promise.all(data.map((r) => notify(r.enquiry_id)));
  return Response.json({ sent: sent.filter(Boolean).length });
}
