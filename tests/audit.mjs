import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
import next from "next";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
const port = 34720,
  hostname = "127.0.0.1",
  base = "http://" + hostname + ":" + port;
const app = next({ dev: false, hostname, port });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((r) => server.listen(port, hostname, r));
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
);
const test = "qa-" + randomUUID();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const { data: c } = await db
    .from("categories")
    .select("id")
    .eq("slug", "chairs")
    .single()
    .throwOnError();
  const { data: p } = await db
    .from("products")
    .insert({
      slug: test,
      name: "[SAMPLE] QA Chair",
      category_id: c.id,
      visible: true,
    })
    .select()
    .single()
    .throwOnError();
  await db
    .from("product_variants")
    .insert({ product_id: p.id, material: "Sample wood", colour: "Sample" })
    .throwOnError();
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 880 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://maps.google.com/**", (r) => r.abort());
    for (const path of [
      "/",
      "/about",
      "/contact",
      "/privacy-policy",
      "/collections?category=chairs",
      "/products/" + test,
    ]) {
      const r = await page.goto(base + path);
      assert.equal(r.status(), 200, path);
      await page
        .locator("h1")
        .first()
        .waitFor({ state: "attached", timeout: 5000 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path,
      );
    }
    await page.getByLabel("Your name").fill(test);
    await page.getByLabel("Phone number").fill("0000000000");
    const request = page.waitForResponse(
      (r) => r.url().includes("/api/enquiries"),
      { timeout: 7000 },
    );
    await page.getByText("Send enquiry").click();
    const response = await request;
    console.log(
      response.status(),
      response.request().headers()["origin"],
      errors,
    );
    assert(response.ok());
    await page
      .getByText("Thank you.", { exact: false })
      .waitFor({ timeout: 10000 });
    assert.deepEqual(errors, []);
    console.log(width, "public pages and enquiry passed");
    await page.close();
  }
  const { data } = await db
    .from("enquiries")
    .select("*,enquiry_alerts(state)")
    .eq("name", test)
    .throwOnError();
  assert.equal(data.length, 2);
  assert(
    data.every(
      (r) =>
        r.enquiry_alerts.state === "pending" &&
        r.options.finish === "Sample wood · Sample",
    ),
  );
  console.log("Both alerts queued");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await db.from("enquiries").delete().eq("name", test).throwOnError();
  await db.from("products").delete().eq("slug", test).throwOnError();
  await browser.close();
  server.close();
  await app.close();
}
