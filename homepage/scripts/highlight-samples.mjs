import { highlightCode } from "ardo/vite";
import { paperTheme } from "ferramenta-family/syntax";
import assert from "node:assert/strict";

import samples from "../app/data/home-samples.json" with { type: "json" };

// Keep only text and color. The specimen renders HTML tags as source, never as markup.
function parseLine(html, source) {
  const tokens = Array.from(
    html.matchAll(/<span style="color:(#[\da-f]{6})[^"]*">([^<]*)<\/span>/gi),
    ([, color, text]) => ({
      color,
      text: text
        .replaceAll(/&#x([\da-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
        .replaceAll("&amp;", "&"),
    }),
  );
  assert.equal(
    tokens.map((token) => token.text).join(""),
    source,
    "Highlighting changed the source",
  );
  return { tokens };
}

async function lines(text, language) {
  const source = text.trimEnd();
  const html = await highlightCode(source, language, { theme: paperTheme });
  const code = html.split("<code>")[1]?.split("</code>")[0];
  assert(code?.includes("color:"), `Missing syntax colors for ${language}`);
  const original = source.split("\n");
  const rendered = code.split("\n");
  assert.equal(rendered.length, original.length);
  return rendered.map((line, index) => parseLine(line, original[index]));
}

function callSource(options) {
  const source = ["const report = await check({", '  root: "site",'];
  for (const [name, globs] of Object.entries(options)) {
    source.push(`  ${name}: [${globs.map((glob) => JSON.stringify(glob)).join(", ")}],`);
  }
  return [...source, "});"].join("\n");
}

export async function highlightedSamples() {
  const { example, versions } = samples;
  const pages = await Promise.all(example.states.map((state) => lines(state.page, "html")));
  const files = await Promise.all(
    example.files.map((file) => lines(file.text, file.path.endsWith(".svg") ? "xml" : "html")),
  );
  const calls = await Promise.all(
    versions.states.map((state) => lines(callSource(state.options), "javascript")),
  );
  const manifest = await lines(versions.manifest, "json");
  const audit = await lines(
    "cargo run --release --locked -- audit build/client \\\n  --site-url https://example.org/ardo/ \\\n  --format json",
    "shellscript",
  );
  return { pages, files, calls, manifest, audit };
}
