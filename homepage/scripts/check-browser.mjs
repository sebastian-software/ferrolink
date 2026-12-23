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
    "Verified all pages at eight widths, the homepage's specimens, workbench, dialogs, chart and menu, navigation, search, focus return, reduced motion and runtime errors.",
  );
} finally {
  await browser?.close();
  await previewServer?.close();
}

/** The homepage's photographs, specimens, workbench, dialogs, chart and menu. */
async function verifyHomepage(page, origin) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL("/", origin).href, { waitUntil: "load" });
  // The banner, five chapter photographs and the opening in the closing band.
  const shots = page.locator("img.mono-banner-photo, img.mono-photograph");
  assert.equal(await shots.count(), 7);
  assert.equal(
    await shots.evaluateAll((images) => new Set(images.map((image) => image.src)).size),
    7,
  );
  await verifyOpening(page);
  await verifyHeaderContrast(page);
  await verifyExample(page);
  await verifyRepairs(page);
  await verifyVersions(page);
  await verifyCommandLine(page);
  await verifyChart(page);
  await verifyWorkbench(page, origin);
  await verifyDialogs(page, origin);
  await verifyHomepageMenu(page, origin);
}
/** The banner photograph with the heading on it, and figures that each lead to their chapter. */
async function verifyOpening(page) {
  const opening = page.locator(".mono-banner img.mono-banner-photo");
  assert.equal(await opening.count(), 1);
  assert.equal(await opening.evaluate((image) => image.closest("a, button") === null), true);
  assert.equal(await page.locator(".mono-banner .mono-banner-copy h1").count(), 1);
  // The instrument starts halfway across the photograph; the copy ends before it.
  for (const width of [1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const copy = await page
      .locator(".mono-banner-copy")
      .locator("h1, p, code, button, a")
      .evaluateAll((parts) => Math.max(...parts.map((part) => part.getBoundingClientRect().right)));
    assert(copy <= width / 2, `The banner copy runs into the photograph at ${width}px: ${copy}px`);
  }
  await verifyCopyButton(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const figures = page.locator(".mono-hero-after ul.mono-hero-figures a");
  assert.equal(await figures.count(), 3);
  for (const href of await figures.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  )) {
    assert.equal(await page.locator(href).count(), 1, `The figure ${href} has no chapter`);
  }
}
/** The dark surface must not swallow the header's controls. */
async function verifyHeaderContrast(page) {
  for (const selector of [selectors.homeMenu, selectors.search]) {
    const channels = await page
      .locator(selector)
      .evaluate((button) => getComputedStyle(button).color.match(/\d+/g).slice(0, 3).map(Number));
    assert(
      channels.every((channel) => channel > 180),
      `${selector} is dark on the dark header: ${channels}`,
    );
  }
}
/** A long install command must not break the word on the button beside it. */
async function verifyCopyButton(page) {
  const button = page.locator(".mono-banner").getByRole("button", { name: "Copy", exact: true });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const box = await button.boundingBox();
    assert(box && box.height < 30, `The Copy button wraps at ${width}px`);
  }
}
async function verifyExample(page) {
  const example = page.locator("#example");
  const report = example.locator(".fl-report");
  const choices = example.getByRole("group", { name: "Build", exact: true });
  await example.getByText("Three issues found", { exact: true }).waitFor();
  assert.match(await report.textContent(), /outside base/);
  assert.match(await report.textContent(), /missing anchor/);
  await choices.getByRole("button", { name: "After the fix", exact: true }).click();
  await example.getByText("No issues found", { exact: true }).waitFor();
  assert.doesNotMatch(await report.textContent(), /missing anchor/);
  assert.match(await report.textContent(), /one external URL, not fetched/);
  await choices.getByRole("button", { name: "Before the fix", exact: true }).click();
  await example.getByText("Three issues found", { exact: true }).waitFor();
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
    assert.deepEqual(await markedLines(example), remaining);
    assert.deepEqual(await reportedLines(example), remaining);
  }
}
/** The lines marked in a specimen's first source file. */
async function markedLines(specimen) {
  return specimen
    .locator(".mono-source-lines")
    .first()
    .locator("li")
    .evaluateAll((lines) =>
      lines.flatMap((line, i) => (line.dataset.marked !== undefined ? [i + 1] : [])),
    );
}
/** The lines a specimen's report names. */
async function reportedLines(specimen) {
  const report = await specimen.locator(".fl-line").allTextContents();
  return report.map((text) => Number(text.split(" ")[1]));
}
async function verifyVersions(page) {
  const versions = page.locator("#versions");
  const report = versions.locator(".fl-report");
  const choices = versions.getByRole("group", { name: "Check", exact: true });
  await versions.getByText("Three issues found", { exact: true }).waitFor();
  assert.match(await report.textContent(), /v1\/index\.html/);
  await choices.getByRole("button", { name: "Skip the archive", exact: true }).click();
  await versions.getByText("Two issues found", { exact: true }).waitFor();
  assert.match(await versions.textContent(), /exclude: \["v1\/\*\*"\]/);
  await choices
    .getByRole("button", { name: "Accept the separate deployment", exact: true })
    .click();
  await versions.getByText("One issue found", { exact: true }).waitFor();
  assert.doesNotMatch(await report.textContent(), /\/v0\//);
}
/** The CI gate and the search audit show what the command line printed. */
async function verifyCommandLine(page) {
  const gate = page.locator("#fit");
  await gate.getByText("Exit code 1", { exact: false }).waitFor();
  assert.match(await gate.locator("pre").textContent(), /3 issues in/);
  await gate.getByRole("button", { name: "All references resolve", exact: true }).click();
  await gate.getByText("Exit code 0", { exact: false }).waitFor();
  assert.match(await gate.locator("pre").textContent(), /No issues/);
  const audit = page.locator("#audit");
  assert.match(await audit.locator("pre").textContent(), /marked noindex/);
  assert.deepEqual(await markedLines(audit), [4, 5, 6]);
}
/** Each workbench tab opens its own panel, by click, from a link and from its published anchor. */
async function verifyWorkbench(page, origin) {
  for (const id of ["anchors", "assets", "paths", "redirects"]) {
    const panel = page.locator(`#mono-panel-${id}`);
    await page.goto(new URL(`/#${id}`, origin).href, { waitUntil: "load" });
    await panel.waitFor();
    const visible = await page.locator("[id^=mono-panel-]:visible").count();
    assert.equal(visible, 1, `#${id} opens more than its own panel`);
    await page.goto(new URL("/", origin).href, { waitUntil: "load" });
    await page.locator(`#overview a[href="#${id}"]`).click();
    await panel.waitFor();
    await page.locator(id === "anchors" ? "#assets" : "#anchors").click();
    await panel.waitFor({ state: "hidden" });
    await page.locator(`#${id}`).click();
    await panel.waitFor();
    await (id === "paths" ? verifyPaths(panel) : verifyCases(panel));
  }
}
async function verifyPaths(panel) {
  await panel.getByText("Eight links, five found", { exact: true }).waitFor();
  assert.match(await panel.textContent(), /\/docs\/Guidebroken link/);
}
/** Every choice in a tab marks exactly the lines its report names. */
async function verifyCases(panel) {
  for (const choice of await panel.getByRole("group").getByRole("button").all()) {
    await choice.click();
    assert.deepEqual(await markedLines(panel), await reportedLines(panel));
  }
}
/** Every dialog opens, fits the window, passes the accessibility check and returns focus. */
async function verifyDialogs(page, origin) {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(new URL("/", origin).href, { waitUntil: "load" });
    const openers = await page.locator('.fl-dialog > button[aria-haspopup="dialog"]').all();
    assert.equal(openers.length, 5, "Expected five dialogs");
    for (const opener of openers) await verifyDialog(page, opener, width);
  }
}
async function verifyDialog(page, opener, width) {
  const name = await opener.textContent();
  await opener.click();
  const dialog = page.locator('.fl-dialog [role="dialog"]:visible');
  await dialog.waitFor();
  const close = await dialog.getByRole("button", { name: /^Close/ }).boundingBox();
  assert(
    close && close.x >= 0 && close.x + close.width <= width && close.height < 48,
    `The dialog "${name}" squeezes its close button at ${width}px`,
  );
  await verifyAccessibility(page, `The dialog "${name}"`, { name: `${width}px` });
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert(
    await opener.evaluate((button) => button === document.activeElement),
    `The dialog "${name}" does not return focus`,
  );
}
async function verifyChart(page) {
  const chart = page.locator("#scanner");
  const race = chart.getByRole("list", { name: /relative to Ferrolink/ }).getByRole("listitem");
  assert.equal(await race.count(), 4);
  assert.match(await race.first().textContent(), /Ferrolink.*1\.00×/);
  assert.match(await race.last().textContent(), /html5ever.*2\.55×/);
  await chart.getByRole("button", { name: "The whole check, all cores", exact: true }).click();
  assert.match(await race.nth(1).textContent(), /html5gum.*0\.96×/);
  assert.doesNotMatch(await chart.textContent(), /NaN|Infinity|undefined/);
}
async function verifyHomepageMenu(page, origin) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/", origin).href, { waitUntil: "load" });
  const button = page.locator(selectors.homeMenu);
  await button.click();
  await page.locator(selectors.nav).getByRole("link", { name: "Guide", exact: true }).waitFor();
  await verifyAccessibility(page, "The open homepage menu", { name: "phone" });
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
