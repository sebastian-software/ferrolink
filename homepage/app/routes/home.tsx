import type { ArdoMetaFunction } from "ardo/runtime";

import { MonoActions, MonoProductPage } from "ferramenta-family/monografie";
import { banner, opening } from "ferramenta-family/photography/ferrolink";
import { displayName, WORKSHOP } from "ferramenta-family/registry";

import { ferrolink, issueKinds, kindLabel, wholeCheck } from "../components/home-data";
import { Fit, Scanner } from "../components/home-engine";
import { Example, Explainer, Paths, SearchAudit, Versions } from "../components/home-reading";
import { license, nodeVersions, rustVersion, version } from "../data/site.json";

// oxlint-disable-next-line react/only-export-components -- Ardo reads route metadata.
export const meta: ArdoMetaFunction = () => [
  { title: "Ferrolink — Catch broken links before they go live." },
  { tagName: "link", rel: "canonical", href: "https://ferrolink.dev/" },
  {
    name: "description",
    content:
      "Ferrolink checks links, assets, and anchors in static builds. Its Rust CLI audits sitemaps, canonicals, and noindex directives before deployment.",
  },
];
// oxlint-disable-next-line react/only-export-components -- Ardo reads the route layout.
export const handle = { layout: "bare" };

const releaseLine = version.split(".").slice(0, 2).join(".");
const install = {
  label: "Installation",
  bridge: "This site already runs the check on every build. Now add it to yours.",
  title: <span id="start">Check the next build.</span>,
  lead: (
    <>
      <p>
        Run the CLI against your output folder, or let the Vite plugin check the site after each
        build. Both use the same Rust engine. The npm package brings a prebuilt binary, so a Node.js
        project needs no Rust toolchain.
      </p>
      <p>
        The getting-started guide walks through both, including sites served under a folder. The
        command line, the library and the npm package are {license} licensed.
      </p>
    </>
  ),
  commands: [
    {
      value: "cli",
      label: "Rust CLI",
      command: "cargo install --locked ferrolink",
      note: (
        <span>
          Requires Rust {rustVersion} or newer. Then run <code>ferrolink check dist</code>.
        </span>
      ),
    },
    {
      value: "npm",
      label: "Node.js and Vite",
      command: "npm install --save-dev ferrolink",
      note: `Requires Node.js ${nodeVersions.join(" or ")}.`,
    },
  ],
};

export default function HomePage() {
  return (
    <MonoProductPage
      hero={{
        product: "ferrolink",
        photo: opening,
        banner,
        instrumentLabel: opening.alt,
        kicker: `${ferrolink.what} · ${releaseLine} · Rust, Node.js and Vite`,
        title: displayName(ferrolink),
        subtitle: "Take readers straight to the right step.",
        pitch: (
          <>
            You’ve just reorganized the guide. Do the old installation links still land on the right
            heading? Ferrolink checks anchors across your built HTML, offline, and points you to the
            exact line to fix. <a href="#example">Repair three links&nbsp;↓</a>
          </>
        ),
        figures: [
          {
            value: `${wholeCheck.milliseconds.toLocaleString("en-US", { maximumFractionDigits: 1 })} ms`,
            label: `for the whole check of ${wholeCheck.pages} pages of the Ardo documentation on ${wholeCheck.threads} threads, measured with Ferrolink ${wholeCheck.version}`,
            href: "#scanner",
          },
          {
            value: issueKinds.length,
            label: `kinds of issue, each reported with its file and line: ${issueKinds.map((kind) => kindLabel(kind)).join(", ")}`,
            href: "#example",
          },
          {
            value: 3,
            label: "ways to run one Rust engine: the command line, Node.js and a Vite build",
            href: "#fit",
          },
        ],
      }}
      close={{
        line: "Catch broken links before they go live.",
        text: "The getting-started guide sets up the command line and the Vite build check, and shows how to read the report.",
      }}
      guide="/guide/getting-started/"
      install={install}
      links={
        <MonoActions>
          <a href="/guide/getting-started/#start-with-the-command-line">CLI guide&nbsp;→</a>
          <a href="/guide/getting-started/#add-a-vite-build-check">Vite setup&nbsp;→</a>
          <a href="/reference/node/">Node.js API&nbsp;→</a>
          <a href={ferrolink.repo}>GitHub&nbsp;↗</a>
          <a href={WORKSHOP.consulting}>Integration and support&nbsp;↗</a>
        </MonoActions>
      }
    >
      <Example />
      <Explainer />
      <Paths />
      <Versions />
      <SearchAudit />
      <Scanner />
      <Fit />
    </MonoProductPage>
  );
}
