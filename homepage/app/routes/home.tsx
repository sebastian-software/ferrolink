import type { ArdoMetaFunction } from "ardo/runtime";

import { MonoActions, MonoHeroInstall, MonoProductPage } from "ferramenta-family/monografie";
import { banner, opening } from "ferramenta-family/photography/ferrolink";
import { displayName } from "ferramenta-family/registry";

import { ferrolink, issueKinds, kindLabel, wholeCheck } from "../components/home-data";
import { Architecture, Finale, Fit, Scanner } from "../components/home-engine";
import { Example, Overview, SearchAudit, Versions, Workbench } from "../components/home-reading";
import { license, nodeVersions, rustVersion, version } from "../data/site.json";

// oxlint-disable-next-line react/only-export-components -- Ardo reads route metadata.
export const meta: ArdoMetaFunction = () => [
  { title: "Ferrolink — The offline link checker for static sites" },
  { tagName: "link", rel: "canonical", href: "https://ferrolink.dev/" },
  {
    name: "description",
    content:
      "Ferrolink checks every link, asset and anchor inside a finished static build, without a server or network, and names the file and line to fix. For the command line, Node.js and Vite.",
  },
];
// oxlint-disable-next-line react/only-export-components -- Ardo reads the route layout.
export const handle = { layout: "bare" };

const releaseLine = version.split(".").slice(0, 2).join(".");
const install = {
  label: "Installation",
  title: <span id="start">Check the next build.</span>,
  lead: (
    <p>
      Run the command line against your output folder, or let the Vite plugin check the site after
      each build. Both use the same Rust engine, and both are {license} licensed.
    </p>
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
      note: `Brings a prebuilt binary, so no Rust toolchain is needed. Requires Node.js ${nodeVersions.join(" or ")}.`,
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
        subtitle: "The offline link checker for static sites.",
        pitch: (
          <>
            <p>
              Native Rust for the command line, Node.js and Vite. It reads the HTML your build
              wrote, without a server or network, and names the file and line of every broken link,
              missing asset and dead anchor inside it.
            </p>
            <MonoHeroInstall
              commands={install.commands.map(({ value, label, command }) => ({
                id: value,
                label,
                command,
              }))}
            />
          </>
        ),
        figures: [
          {
            value: wholeCheck.time,
            label: `to check ${wholeCheck.pages} pages of the Ardo documentation on ${wholeCheck.threads} threads, measured with Ferrolink ${wholeCheck.version}`,
            href: "#scanner",
          },
          {
            value: 0,
            label: "network requests: links to other hosts are counted, never fetched",
            href: "#architecture",
          },
          {
            value: issueKinds.length,
            label: `kinds of issue, each with its file and line: ${issueKinds.map((kind) => kindLabel(kind)).join(", ")}`,
            href: "#example",
          },
        ],
      }}
      guide="/guide/getting-started/"
      install={install}
      finale={<Finale />}
      links={
        <MonoActions>
          <a href="/guide/getting-started/#start-with-the-command-line">CLI guide&nbsp;→</a>
          <a href="/guide/getting-started/#add-a-vite-build-check">Vite setup&nbsp;→</a>
          <a href="/reference/node/">Node.js API&nbsp;→</a>
          <a href={ferrolink.repo}>GitHub&nbsp;↗</a>
        </MonoActions>
      }
    >
      <Example />
      <Overview />
      <Scanner />
      <Architecture />
      <Workbench />
      <Versions />
      <SearchAudit />
      <Fit />
    </MonoProductPage>
  );
}
