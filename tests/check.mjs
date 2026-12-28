import assert from "node:assert/strict";
import { chromium } from "playwright";
import next from "next";
import { createServer } from "node:http";
const app = next({ dev: false });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const width of [360, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    assert.equal(
      await page.locator('a[href^="tel"]').first().getAttribute("href"),
      "tel:+917015786709",
    );
    assert(
      await page.evaluate(async () => {
        await document.fonts.ready;
        return ["Cormorant Garamond Variable", "Inter Variable"].every((name) =>
          [...document.fonts].some(
            (f) => f.family.includes(name) && f.status === "loaded",
          ),
        );
      }),
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.keyboard.press("Tab");
    assert(await page.locator("a:focus").count());
    assert.deepEqual(errors, []);
    await page.goto(base + "/admin");
    assert.equal(new URL(page.url()).pathname, "/admin/login");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL)
      assert(await page.getByRole("button", { name: "Sign in" }).isDisabled());
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
  await app.close();
}
