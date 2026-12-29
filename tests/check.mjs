import assert from "node:assert/strict";
import { chromium } from "playwright";
import next from "next";
import { createServer } from "node:http";
process.env.SITE_URL = "https://store.example";
const app = next({ dev: false });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const sitemap = await (await fetch(base + "/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => match[1],
  );
  const categories = urls.filter((url) => url.includes("?category="));
  assert(categories.length > 0);
  const titles = new Set();
  const descriptions = new Set();
  const audit = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  for (const url of urls.filter((url) => !url.includes("/products/"))) {
    const path = url.replace(process.env.SITE_URL, "");
    const response = await audit.goto(base + path, {
      waitUntil: "domcontentloaded",
    });
    assert.equal(response.status(), 200, path);
    assert.equal(
      await audit.locator("link[rel=canonical]").evaluate((link) => link.href),
      url,
    );
    const title = await audit.title();
    const description = await audit
      .locator("meta[name=description]")
      .getAttribute("content");
    assert(title && !titles.has(title), path);
    assert(description && !descriptions.has(description), path);
    titles.add(title);
    descriptions.add(description);
    assert.equal(
      await audit.locator("meta[name=robots][content*=noindex]").count(),
      0,
    );
    assert(
      await audit.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    );
    if (path === "/") {
      const store = JSON.parse(
        await audit
          .locator('script[type="application/ld+json"]')
          .first()
          .textContent(),
      );
      assert.equal(store.address.postalCode, "121001");
    }
  }
  const missing = await audit.goto(
    base + "/collections?category=missing-category-test",
  );
  assert(
    missing.status() === 404 ||
      (await audit.locator("meta[name=robots][content*=noindex]").count()),
  );
  console.log("SEO checks passed for", titles.size, "pages");
  await audit.close();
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
      "tel:+918607272173",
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
    const clearance = await page
      .locator(".reel")
      .evaluate(
        (hero) =>
          hero.getBoundingClientRect().bottom -
          hero.querySelector(".reelbar").getBoundingClientRect().bottom,
      );
    assert(clearance >= 64, "Keep gallery controls clear of the hosting badge");
    if (width < 500) {
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await page.locator("#showroom-menu a").first().waitFor();
      await page.keyboard.press("Escape");
      assert(!(await page.locator("#showroom-menu").isVisible()));
    }
    const film = page.locator(".furniture-film");
    await page.waitForFunction(
      () => document.querySelector(".furniture-film")?.currentTime > 0,
    );
    assert(Math.abs((await film.evaluate((v) => v.duration)) - 20) < 0.1);
    await page.getByRole("button", { name: "Pause film" }).click();
    for (let i = 0; i < 5; i++) {
      await page.locator(".film-controls .chapter").nth(i).click();
      assert(
        Math.abs((await film.evaluate((v) => v.currentTime)) - 4 * i) < 0.1,
      );
    }
    // Wait for the actual model's first frame. The canvas alone can still be loading.
    if (
      await page.evaluate(() => {
        const gl = document.createElement("canvas").getContext("webgl2");
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return (
          !!gl &&
          (navigator.deviceMemory ?? 8) >= 2 &&
          !navigator.connection?.saveData
        );
      })
    ) {
      const chair = page.locator('.chair-viewer[data-ready="true"] canvas');
      await chair.waitFor({ timeout: 15000 });
      const originalChair = await chair.elementHandle();
      await page
        .locator(".build")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await page
        .locator(".build .canvas span:visible")
        .first()
        .waitFor({ timeout: 5000 });
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      await page.waitForTimeout(400);
      assert(
        await originalChair.evaluate((el) => el.isConnected),
        "Reuse the chair when leaving the section",
      );
      await page.getByRole("button", { name: "Explore in 3D" }).click();
      await page
        .locator(".studio[data-take] canvas")
        .waitFor({ timeout: 20000 });
      assert.equal(await page.locator(".film img").count(), 0);
      const canvas = page.locator(".turntable canvas");
      const bounds = await canvas.boundingBox();
      assert(
        Math.abs(bounds.width - width) < 2,
        "The room should cover the entire hero",
      );
      if (width === 1440) {
        const first = await canvas.elementHandle();
        await page.evaluate(() => window.scrollTo(0, innerHeight * 1.05));
        await page.locator('.studio[data-take="texture"]').waitFor();
        await page.evaluate(() => window.scrollTo(0, innerHeight * 3.5));
        await page.waitForTimeout(300);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.locator('.studio[data-take="form"]').waitFor();
        assert(
          await first.evaluate((el) => el.isConnected),
          "Preserve the scene when scrolling back",
        );
      }
      await page.getByRole("button", { name: "Back to film" }).click();
      await film.waitFor();
    }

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
