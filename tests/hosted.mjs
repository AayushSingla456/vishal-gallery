import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
import next from "next";
import { createServer } from "node:http";
import env from "@next/env";

env.loadEnvConfig(process.cwd());
assert.match(
  process.env.TEST_PROJECT_REF ?? "",
  /^[a-z]{20}$/,
  "Set TEST_PROJECT_REF for the dedicated test deployment",
);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(url, "https://" + process.env.TEST_PROJECT_REF + ".supabase.co");
const options = { auth: { autoRefreshToken: false, persistSession: false } };
const service = createClient(url, process.env.SUPABASE_SECRET_KEY, options);
const anon = createClient(
  url,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  options,
);
assert((await anon.from("enquiries").select("id").limit(1)).error);
assert.equal((await anon.from("categories").select("id")).data?.length, 5);
const app = next({ dev: false, hostname: "127.0.0.1", port: 34719 });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(34719, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
const email = "qa-" + randomUUID() + "@example.com";
const password = randomBytes(30).toString("base64url") + "#1aB";
let browser, id;
const slug = "qa-" + randomUUID();
try {
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error)
    throw Error(
      "Failed to provision temporary test identity: " +
        error.status +
        " " +
        error.code +
        " " +
        error.message,
    );
  id = data.user.id;
  const setActive = async (active) => {
    const { error } = await service
      .from("users")
      .upsert({ id, display_name: "Temporary QA", active });
    if (error) throw Error(error.message);
  };
  await setActive(false);
  browser = await chromium.launch({ channel: "chrome" });
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    await page.goto(base + "/admin");
    const signIn = async () => {
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign in" }).click();
    };
    if (width === 390) {
      await signIn();
      await page.waitForURL("**/admin/login?error=1");
      await setActive(true);
    }
    await signIn();
    await page.waitForURL(base + "/admin");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    for (const view of [
      "products",
      "categories",
      "collections",
      "settings",
      "enquiries",
    ]) {
      await page.goto(base + "/admin?view=" + view);
      await page
        .locator("h1")
        .filter({ hasText: view })
        .waitFor({ timeout: 7000 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        view,
      );
      if (view === "products" && width === 390) {
        const form = page.locator("article").first();
        await form.getByLabel("Name", { exact: true }).fill("QA sample");
        await form.getByLabel("URL slug").fill(slug);
        await form.getByText("Save", { exact: true }).click();
        await page
          .getByText("QA sample · Hidden")
          .first()
          .waitFor({ timeout: 8000 });
        assert.equal(
          (await anon.from("products").select("id").eq("slug", slug)).data
            .length,
          0,
        );
        const record=page.locator("details.record").filter({hasText:"QA sample"});
        await record.locator("summary").first().click();
        const file=record.locator('input[type=file]');
        const desc=record.getByLabel("Accessible description");
        await desc.fill("Temporary integrity check");
        const upload=record.getByRole("button",{name:"Upload",exact:true});
        await file.setInputFiles({name:"invalid.png",mimeType:"image/png",buffer:Buffer.from("invalid")});
        await upload.click();
        await record.getByText(/Upload failed/).waitFor({timeout:12000});
        await file.setInputFiles({name:"valid.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});
        await upload.click();
        await record.getByText("Uploaded",{exact:true}).waitFor({timeout:12000});
        console.log("Invalid file rejected and PNG uploaded");
      }
    }
    const csv = await page.request.get(base + "/api/admin/export");
    assert((await csv.text()).includes("created_at,name,phone"));
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL(base + "/admin/login");
    await page.goto(base + "/admin");
    assert.equal(page.url(), base + "/admin/login");
    console.log(width, "owner sign-in and sign-out passed");
    await page.close();
  }
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
} finally {
  if (id) {
    const {data}=await service.from("products").select("product_media(storage_path)").eq("slug",slug).maybeSingle();
    if(data?.product_media.length) await service.storage.from("gallery-images").remove(data.product_media.map(m=>m.storage_path));
    await service.from("products").delete().eq("slug", slug).throwOnError();
    await service
      .from("activity_log")
      .delete()
      .eq("actor_id", id)
      .throwOnError();
    const { error } = await service.auth.admin.deleteUser(id);
    if (error) throw Error("Temporary QA identity cleanup failed");
  }
  await browser?.close();
  server.close();
  await app.close();
}
