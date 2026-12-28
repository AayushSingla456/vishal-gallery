import { leads } from "@/lib/server/data";
export async function GET(req: Request) {
  const s = new URL(req.url).searchParams;
  const rows = await leads(s.get("q") || "", s.get("status") || "");
  const keys = [
    "created_at",
    "name",
    "phone",
    "product_name",
    "options",
    "message",
    "notes",
    "status",
  ];
  function cell(value: unknown) {
    const v =
      value == null
        ? ""
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);
    return (
      '"' + (/^\s*[=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"'
    );
  }
  return new Response(
    "\ufeff" +
      [
        keys.join(","),
        ...rows.map((row) => keys.map((k) => cell(row[k])).join(",")),
      ].join("\r\n"),
    {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="enquiries.csv"',
        "cache-control": "private,no-store",
      },
    },
  );
}
