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
              slug: "new-laptop",
              name: "Nouveau portable",
              permalink: "https://shop.recytech.me/products/new-laptop",
              categories: [{ name: "Ordinateur portable" }],
              images: [],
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
      assert.equal(
        await page.locator("#products h3").innerText(),
        "Nouveau portable",
      );
      assert.equal(
        await page.locator("#products .card").getAttribute("href"),
        "https://shop.recytech.me/products/new-laptop",
      );
      assert.equal(await page.locator("#deal b").innerText(), "20");
      assert.equal(
        await page.locator("#location .rental-cta").getAttribute("href"),
        "https://shop.recytech.me/#location",
      );
      assert.equal(
        await page.locator("#rental-faq a").getAttribute("href"),
        "https://shop.recytech.me/#location",
      );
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
      const teamLinks = await page
        .locator("#team .members a")
        .evaluateAll((links) =>
          links.map((link) => ({
            href: link.href,
            target: link.target,
            rel: link.rel,
          })),
        );
      assert.deepEqual(
        teamLinks.map((link) => link.href),
        [
          "https://www.instagram.com/achilleroussela/",
          "https://www.instagram.com/jdm.julien/",
          "https://www.isaiapla.ci/",
          "https://github.com/Vital-Vuillaume",
          "https://www.instagram.com/augustin_st1/",
        ],
      );
      assert.ok(
        teamLinks.every(
          (link) => link.target === "_blank" && link.rel.includes("noopener"),
        ),
      );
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

for (const scenario of ["empty", "unavailable", "invalid"]) {
  test(`catalog handles ${scenario} responses without stale products`, async () => {
    const page = await browser.newPage();
    try {
      await page.route("https://shop.recytech.me/api/products", (route) =>
        route.fulfill({
          status: scenario === "unavailable" ? 503 : 200,
          contentType: "application/json",
          body: JSON.stringify(scenario === "invalid" ? { error: true } : []),
        }),
      );
      await page.goto(baseUrl, { waitUntil: "networkidle" });
      assert.equal(
        await page.locator("#products").getAttribute("aria-busy"),
        "false",
      );
      assert.equal(await page.locator("#products .card").count(), 0);
      assert.equal(await page.locator("#deal").isVisible(), false);
      assert.equal(
        await page.locator("#sync a").getAttribute("href"),
        "https://shop.recytech.me/",
      );
    } finally {
      await page.close();
    }
  });
}

test("catalog filters unavailable products and treats API text as text", async () => {
  const page = await browser.newPage();
  try {
    const product = {
      name: '<img src=x onerror="window.untrusted=true">',
      price: "30",
      status: "publish",
      stock_status: "instock",
      permalink: "https://shop.recytech.me/products/new-monitor",
      images: [{ src: "javascript:alert(1)" }],
      categories: [{ name: "Écran" }],
    };
    await page.route("https://shop.recytech.me/api/products", (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify([
          product,
          { ...product, stock_status: "outofstock" },
          { ...product, status: "draft" },
          { ...product, permalink: "https://untrusted.example/product" },
          { ...product, price: "bad" },
        ]),
      }),
    );
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    assert.equal(await page.locator("#products .card").count(), 1);
    assert.equal(await page.locator("#products h3").innerText(), product.name);
    assert.equal(await page.locator("#products h3 img").count(), 0);
    assert.equal(
      await page.locator("#products img").getAttribute("src"),
      "/images/brand/logo-paper.svg",
    );
    assert.equal(await page.locator("#deal").isVisible(), false);
    assert.equal(await page.evaluate(() => window.untrusted), undefined);
  } finally {
    await page.close();
  }
});
