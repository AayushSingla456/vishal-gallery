import next from "next";
import lighthouse from "lighthouse";
import { chromium } from "playwright";
import { createServer } from "node:http";
const hostname = "127.0.0.1",
  port = 34722;
process.env.SITE_URL = "http://127.0.0.1:34722";
const app = next({ dev: false, hostname, port });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((r) => server.listen(port, hostname, r));
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--remote-debugging-port=34801",
    "--remote-debugging-address=127.0.0.1",
  ],
});
try {
  const { lhr } = await lighthouse("http://127.0.0.1:34722/", {
    port: 34801,
    onlyCategories: ["performance", "accessibility", "seo", "best-practices"],
    logLevel: "error",
  });
  console.log(lhr.audits["errors-in-console"].details?.items?.map(i=>[i.url?.split('?')[0],i.description?.slice(0,120)]));
  console.log(lhr.audits["network-requests"].details?.items?.filter(i=>i.statusCode===404).map(i=>i.url.split('?')[0]))
  for (const cat of Object.values(lhr.categories))
    console.log(
      cat.title,
      cat.score,
      cat.auditRefs
        .filter((x) => x.weight > 0 && lhr.audits[x.id].score === 0)
        .map((x) => x.id),
    );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
  await app.close();
}
