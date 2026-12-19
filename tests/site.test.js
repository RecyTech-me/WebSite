const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { test, before, after } = require("node:test");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const policy = fs
  .readFileSync(path.join(root, ".htaccess"), "utf8")
  .match(/Content-Security-Policy "([^"]+)"/)[1];
const contentTypes = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
let server;
let browser;
let baseUrl;

before(async () => {
  server = http.createServer((request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;
    const file = path.resolve(
      root,
      "." + (pathname === "/" ? "/index.html" : pathname),
    );
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader(
      "Content-Type",
      contentTypes[path.extname(file)] || "application/octet-stream",
    );
    response.setHeader("Content-Security-Policy", policy);
    response.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined,
  });
});
after(async () => {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
});

for (const width of [390, 1440]) {
  test(`landing page works at ${width}px with the production CSP`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.route("https://shop.recytech.me/api/products", (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify([
            {
              slug: "dell-latitude-e5550",
              status: "publish",
              stock_status: "instock",
              price: "20",
            },
          ]),
        }),
      );
      await page.goto(baseUrl, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page.locator("h1").innerText(),
        "Des PC de pro\nà petits prix",
      );
      assert.equal(await page.locator("#products .card").count(), 1);
      assert.equal(await page.locator("#deal b").innerText(), "20");
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      await page.click('.actions a[href="#contact"]');
      await page.click('a[href="#donation-equipment"]');
      assert.equal(
        await page.locator("#donation-equipment").getAttribute("open"),
        "",
      );
      if (width === 390) {
        await page.click("#toggle");
        await page.click('nav a[href="#team"]');
        assert.equal(await page.locator("nav").isVisible(), false);
      }
      assert.equal(await page.locator("#team li").count(), 5);
      await page.locator(".workbench").scrollIntoViewIfNeeded();
      await page.waitForFunction(() =>
        Array.from(document.images).every(
          (image) => image.complete && image.naturalWidth > 0,
        ),
      );
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  });
}
