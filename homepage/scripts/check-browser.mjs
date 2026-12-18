/* eslint-disable security/detect-non-literal-fs-filename -- Vite and axe paths are package-owned; pages come from the site route list. */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";

import { expectedPages, pagePath } from "./site-pages.mjs";

const homepageRoot = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const requestedPort = Number(process.env.FERROLINK_PREVIEW_PORT ?? 0);
assert(
  Number.isInteger(requestedPort) && requestedPort >= 0 && requestedPort <= 65_535,
  "FERROLINK_PREVIEW_PORT must be a valid TCP port",
);
const selectors = {
  nav: ".mono-header .mono-menu nav",
  // Documentation pages carry Ardo's drawer; the homepage folds its links into the Monografie menu.
  menu: 'button[aria-label="Toggle menu"]',
  homeMenu: ".mono-header .mono-menu-button",
  flyout: '[role="dialog"]',
  search: 'button[aria-label="Search"]',
};

let browser;
let previewServer;
try {
  previewServer = await preview({
    configFile: false,
    root: homepageRoot,
    logLevel: "silent",
    base: "/",
    build: { outDir: "build/client" },
    preview: {
      host: "127.0.0.1",
      port: requestedPort,
      strictPort: requestedPort !== 0,
    },
  });
  const address = previewServer.httpServer.address();
  assert(
    address && typeof address !== "string",
    "Vite preview did not expose a listening TCP address",
  );
  const origin = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ colorScheme: "light" });
  const runtimeErrors = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  for (const pageFile of expectedPages) {
    for (const viewport of [
      { name: "phone-small", width: 320, height: 760 },
      { name: "phone-compact", width: 375, height: 812 },
      { name: "phone", width: 390, height: 844 },
      { name: "phone-wide", width: 640, height: 900 },
      { name: "tablet", width: 768, height: 1024 },
      { name: "landscape", width: 844, height: 390 },
      { name: "tablet-wide", width: 1024, height: 900 },
      { name: "desktop", width: 1440, height: 900 },
    ]) {
      await verifyViewport({ page, pageFile, viewport, origin });
    }
  }

  await verifyHomepage(page, origin);
  await verifyNavigation(page, origin);
  await verifySearch(page, origin);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const motion = await page
    .locator(".mono, .mono *")
    .evaluateAll((elements) =>
      elements
        .map((element) => getComputedStyle(element).animationDuration)
        .filter((value) => value !== "0s"),
    );
  assert.deepEqual(motion, [], "Reduced motion still animates the page");
  assert.deepEqual(runtimeErrors, [], "The site raised browser runtime errors");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await capture(page, origin);
  console.log(
    "Verified all pages at eight widths, the homepage's real-output toggles, chart and menu, navigation, search, focus return, reduced motion and runtime errors.",
  );
} finally {
  await browser?.close();
  await previewServer?.close();
}

/** The homepage's toggles, the chart's tooltip and the Monografie menu. */
async function verifyHomepage(page, origin) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL("/", origin).href, { waitUntil: "load" });
  // The banner and the five chapter photographs, each its own picture.
  const shots = page.locator("img.mono-banner-photo, img.mono-photograph");
  assert.equal(await shots.count(), 6);
  assert.equal(
    await shots.evaluateAll((images) => new Set(images.map((image) => image.src)).size),
    6,
  );
  await verifyOpening(page);
  await verifyExample(page);
  await verifyRepairs(page);
  await verifyPaths(page);
  await verifyVersions(page);
  await verifyDetails(page);
  await verifyChart(page);
  await verifyHomepageMenu(page, origin);
}
/** The banner photograph with the heading on it, and figures that each lead to their chapter. */
async function verifyOpening(page) {
  const opening = page.locator(".mono-banner img.mono-banner-photo");
  assert.equal(await opening.count(), 1);
  assert.equal(await opening.evaluate((image) => image.closest("a, button") === null), true);
  assert.equal(await page.locator(".mono-banner .mono-banner-copy h1").count(), 1);
  const figures = page.locator(".mono-hero-after ul.mono-hero-figures a");
  assert.equal(await figures.count(), 3);
  for (const href of await figures.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  )) {
    assert.equal(await page.locator(href).count(), 1, `The figure ${href} has no chapter`);
  }
}
async function verifyExample(page) {
  const example = page.locator("#example");
  const choices = example.getByRole("group", { name: "Build", exact: true });
  await example.getByText("Three issues found", { exact: true }).waitFor();
  assert.match(await example.textContent(), /outside base/);
  assert.match(await example.textContent(), /missing anchor/);
  await choices.getByRole("button", { name: "After the fix", exact: true }).click();
  await example.getByText("No issues found", { exact: true }).waitFor();
  assert.doesNotMatch(
    await example.locator(".mono-facing").first().textContent(),
    /missing anchor/,
  );
  assert.match(await example.textContent(), /one external URL, not fetched/);
  await choices.getByRole("button", { name: "Before the fix", exact: true }).click();
  await example.getByText("Three issues found", { exact: true }).waitFor();
  await example.locator("summary").click();
  assert.match(await example.textContent(), /id="install"/);
  await example.locator("summary").click();
}
async function verifyRepairs(page) {
  const example = page.locator("#example");
  const fixes = example.getByRole("checkbox");
  assert.equal(await fixes.count(), 3);
  // Toggle one control at a time through all eight combinations.
  for (const index of [0, 1, 0, 2, 0, 1, 0, 2]) {
    await fixes.nth(index).click();
    const remaining = await fixes.evaluateAll((inputs) =>
      inputs.flatMap((input, i) => (input.checked ? [] : [i + 3])),
    );
    const marked = await example
      .locator(".mono-source-lines")
      .first()
      .locator("li")
      .evaluateAll((lines) =>
        lines.flatMap((line, i) => (line.dataset.marked !== undefined ? [i + 1] : [])),
      );
    assert.deepEqual(marked, remaining);
    const report = await example.locator(".fl-where").allTextContents();
    assert.deepEqual(
      report.map((text) => Number(text.split(" ")[1])),
      remaining,
    );
  }
}
async function verifyPaths(page) {
  const paths = page.locator("#paths");
  await paths.getByText("Eight links, five found", { exact: true }).waitFor();
  assert.match(await paths.textContent(), /\/docs\/Guidebroken link/);
}
async function verifyVersions(page) {
  const versions = page.locator("#versions");
  const choices = versions.getByRole("group", { name: "Check", exact: true });
  await versions.getByText("Three issues found", { exact: true }).waitFor();
  assert.match(await versions.textContent(), /v1\/index\.html/);
  await choices.getByRole("button", { name: "Skip the archive", exact: true }).click();
  await versions.getByText("Two issues found", { exact: true }).waitFor();
  assert.match(await versions.textContent(), /exclude: \["v1\/\*\*"\]/);
  await choices
    .getByRole("button", { name: "Accept the separate deployment", exact: true })
    .click();
  await versions.getByText("One issue found", { exact: true }).waitFor();
  assert.doesNotMatch(await versions.locator(".mono-facing").first().textContent(), /\/v0\//);
}
async function verifyDetails(page) {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ["versions", "audit"]) {
      const section = page.locator(`#${id}`);
      await section.locator("summary").click();
      await section.locator(id === "audit" ? "table" : ".mono-file-tree").waitFor();
      assert(
        await page.evaluate(
          () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth,
        ),
      );
      await section.locator("summary").click();
    }
  }
}

async function verifyChart(page) {
  const chart = page.locator("#scanner");
  await chart.getByRole("button", { name: "The whole check, all cores", exact: true }).click();
  const bar = chart.locator(".mono-bars li").nth(1);
  await bar.focus();
  await chart.locator(".mono-tip[data-show]").waitFor();
  assert.match(await chart.locator(".mono-tip").textContent(), /Ferroni/);
  assert.doesNotMatch(await chart.textContent(), /NaN|Infinity|undefined/);
}
async function verifyHomepageMenu(page, origin) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/", origin).href, { waitUntil: "load" });
  const button = page.locator(selectors.homeMenu);
  await button.click();
  await page.locator(selectors.nav).getByRole("link", { name: "Guide", exact: true }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await button.getAttribute("aria-expanded"), "false", "The menu did not close");
  assert(
    await button.evaluate((element) => element === document.activeElement),
    "Menu focus was not restored",
  );
}
async function verifyNavigation(page, origin) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/guide/getting-started/", origin).href, { waitUntil: "load" });
  await page.getByRole("heading", { name: "Getting started", level: 1, exact: true }).waitFor();
  const menu = page.locator(selectors.menu);
  await focusMenuByKeyboard(page, menu);
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  assert(
    await menu.evaluate((element) => element === document.activeElement),
    "Menu focus was not restored",
  );
  await page.keyboard.press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Getting started", exact: true })
    .click();
  await page.waitForURL((url) => url.pathname.startsWith("/guide/getting-started"));
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await verifyLandscape(page, origin);
}
async function focusMenuByKeyboard(page, menu) {
  let reached = false;
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await menu.evaluate((element) => element === document.activeElement)) {
      reached = true;
      break;
    }
  }
  assert(reached, "Keyboard navigation does not reach the menu");
}
async function verifyLandscape(page, origin) {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(new URL("/reference/node/", origin).href, { waitUntil: "load" });
  const table = page
    .locator('div[role="region"][tabindex="0"]')
    .filter({ has: page.locator("table") })
    .first();
  await table.focus();
  assert(
    await table.evaluate((element) => element === document.activeElement),
    "Markdown tables are not keyboard focusable",
  );
  await page.locator(selectors.menu).focus();
  await page.keyboard.press("Enter");
  const lastLink = page.getByRole("dialog").getByRole("link").last();
  await lastLink.focus();
  const bounds = await lastLink.boundingBox();
  // One pixel of slack for subpixel layout, as in the page overflow check.
  assert(
    bounds && bounds.y >= 0 && bounds.y + bounds.height <= 391,
    "Landscape menu link leaves the viewport",
  );
  await page.keyboard.press("Escape");
}
async function verifySearch(page, origin) {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(new URL("/", origin).href, { waitUntil: "load" });
    const search = page.locator(selectors.search);
    await search
      .locator("kbd")
      .first()
      .evaluate((element) => {
        element.textContent = "Ctrl";
      });
    await search.hover();
    const hint = await search.locator('span[aria-hidden="true"]').boundingBox();
    assert(hint && hint.x >= 0 && hint.x + hint.width <= width, "Search hint leaves the viewport");
    await search.click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("input").fill("outside_base");
    await dialog.locator('a[href*="/reference/node"]').first().waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert(
      await search.evaluate((element) => element === document.activeElement),
      "Search focus was not restored",
    );
  }
}
async function capture(page, origin) {
  await mkdir(join(tmpdir(), "ferrolink-review"), { recursive: true });
  for (const [path, label] of [
    ["/", "home"],
    ["/guide/getting-started/", "guide"],
    ["/reference/node/", "reference"],
    ["/evidence/parsers/", "evidence"],
  ]) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(new URL(path, origin).href, { waitUntil: "load" });
      await page.screenshot({
        path: join(tmpdir(), `ferrolink-review/${label}-${width}.png`),
        fullPage: true,
      });
    }
  }
}

async function verifyViewport({ page, pageFile, viewport, origin }) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(new URL(pagePath(pageFile), origin).href, { waitUntil: "load" });
  const layout = await page.evaluate(() => ({
    width: globalThis.document.documentElement.clientWidth,
    pageWidth: Math.max(
      globalThis.document.documentElement.scrollWidth,
      globalThis.document.body.scrollWidth,
    ),
  }));
  assert(
    layout.pageWidth <= layout.width + 1,
    `${pageFile} has horizontal page overflow at ${viewport.name} width ${viewport.width}px: ${layout.pageWidth}px`,
  );

  await verifyHeader(page, pageFile, viewport);
  await verifyAccessibility(page, pageFile, viewport);
  console.log(`Verified ${pageFile} at ${viewport.name} (${viewport.width}px).`);
}
/** The display of the first element a selector finds, or "none" when there is none. */
async function display(page, selector) {
  const element = page.locator(selector).first();
  if ((await element.count()) === 0) return "none";
  return element.evaluate((node) => getComputedStyle(node).display);
}
async function verifyHeader(page, pageFile, viewport) {
  // The Monografie header folds its links into a menu below 961px. On the
  // homepage the menu button takes them; documentation pages hide it and keep
  // Ardo's drawer, which also stands in for the guide sidebar while it is hidden.
  assert(
    await page.locator(selectors.search).isVisible(),
    "The site should keep search visible at each checked viewport",
  );
  // Documentation pages fold the header's links into Ardo's menu where Ardo's
  // sidebar folds away.
  const wide = viewport.width >= (pageFile === "index.html" ? 961 : 1024);
  const links = await display(page, ".mono-header .mono-menu");
  if (wide) assert.notEqual(links, "none", `${pageFile} hides the header links on wide screens`);
  else assert.equal(links, "none", `${pageFile} shows the header links at ${viewport.name}`);
  const homeMenu = await display(page, selectors.homeMenu);
  if (pageFile === "index.html") {
    assert.equal(homeMenu === "none", wide, `${pageFile} menu button at ${viewport.name}`);
    return;
  }
  assert.equal(homeMenu, "none", `${pageFile} shows a second menu at ${viewport.name}`);
  const drawer = await display(page, selectors.menu);
  const sidebar = await display(page, ".mono-ardo-shell .ardo-sidebar");
  assert(
    drawer !== "none" || sidebar !== "none",
    `${pageFile} offers no documentation navigation at ${viewport.name}`,
  );
}
async function verifyAccessibility(page, pageFile, viewport) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () =>
    globalThis.axe.run(globalThis.document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    }),
  );
  if (results.violations.length === 0) return;
  const details = results.violations
    .map((violation) => {
      const targets = violation.nodes
        .map((node) => `  ${node.target.join(", ")}: ${node.failureSummary}`)
        .join("\n");
      return `${violation.id} (${violation.impact}): ${violation.help}\n${targets}`;
    })
    .join("\n");
  throw new Error(`Accessibility violations on ${pageFile} at ${viewport.name} width:\n${details}`);
}
