import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoChapter,
  MonoCredit,
  MonoEcosystemFinale,
  MonoLayerStack,
  MonoPhotograph,
  MonoSpread,
  MonoTerms,
  MonoWide,
} from "ferramenta-family/monografie";
import { opening, scan } from "ferramenta-family/photography/ferrolink";

import { license, nodeVersions, version } from "../data/site.json";
import { GateSpecimen } from "./gate-specimens";
import { samples, wholeCheck } from "./home-data";
import { ParserComparison } from "./parser-comparison";

/* The homepage's engine chapters: how fast pages are read, how the layers fit
   together, where the check runs, and the light closing band. */

const { measured, phases, tasks } = samples.speed;
const measuredOn = new Date(`${measured.date}T00:00:00Z`).toLocaleDateString("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** The tokenizers that finished the whole check ahead of Ferroni, if any. */
const aheadOnAllCores = (tasks.find((task) => task.id === "check")?.rows ?? [])
  .filter((row) => row.ratio < 1)
  .map((row) => row.id);

/** How the parser figures were measured, from docs/parsers.md. */
function Conditions() {
  return (
    <div className="fl-prose">
      <p>
        Recorded on {measuredOn} on an {measured.machine}, with Ferrolink {measured.ferrolink}{" "}
        during its development, before that version was released, and Ferroni {measured.ferroni}.
        Commit <code>{measured.revision}</code> is the last that holds all four scanners.
      </p>
      <p>
        The pages were the {measured.pages.toLocaleString("en-US")} pages of a build of the Ardo
        documentation, {measured.megabytes.toLocaleString("en-US")} MB of HTML. Every scanner fed
        the same code that collects links and anchors. The whole check ran on {measured.threads}{" "}
        threads and includes finding the files and checking every reference.
      </p>
      <p>
        On markup with an unclosed quote, the expressions pick up at the next tag where a browser
        would not, and they decode only the character references that occur in addresses. On both
        builds of the Ardo documentation that were measured, every scanner reported the same issues.
      </p>
      <p>
        The current release, {version}, has not been measured against the tokenizers: they were
        removed from the code once the decision was made. Other link checkers were not part of this
        comparison.
      </p>
    </div>
  );
}

export function Scanner() {
  return (
    <MonoChapter
      id="scanner"
      label="Speed"
      title={`${wholeCheck.pages.toLocaleString("en-US")} pages, checked in ${wholeCheck.time}.`}
      photo={{ ...scan, position: "left" }}
      lead={
        <>
          <p>
            That is the whole check of the Ardo documentation on {wholeCheck.threads} threads: find
            the files, read {measured.megabytes.toLocaleString("en-US")} MB of HTML and resolve
            every reference.
          </p>
          <p>
            A link checker needs only the tags that carry addresses and the IDs that anchors land
            on. Two regular expressions pick those out. On one thread, they finished ahead of three
            HTML tokenizers.{" "}
            {aheadOnAllCores.length > 0 && (
              <>
                Across all cores the lead shrinks, and {aheadOnAllCores.join(" and ")} came in
                slightly ahead.
              </>
            )}
          </p>
        </>
      }
    >
      <ParserComparison
        conditions={<Conditions />}
        report={<Link to="/evidence/parsers/">Read the full parser comparison&nbsp;→</Link>}
      />
    </MonoChapter>
  );
}

const milliseconds = (value: number) => `${String(value)} ms`;

const LAYERS = [
  {
    code: "L1",
    role: "Find",
    title: "Ferralk walks the build folder",
    metric: milliseconds(phases.walk),
    status: "Walk",
    chips: ["Parallel directory walk", "Hidden files included", "One index of every file"],
    tone: "core",
  },
  {
    code: "L2",
    role: "Read",
    title: "Ferroni scans tags and attributes",
    metric: milliseconds(phases.scan),
    status: "Scan",
    chips: ["Pages in parallel", "Links, IDs and base href", "Comments and scripts skipped"],
    tone: "core",
  },
  {
    code: "L3",
    role: "Resolve",
    title: "URLs resolve like in a browser and map like on a host",
    metric: milliseconds(phases.check),
    status: "Check",
    chips: ["Relative URLs", "Site base path", "index.html and .html", "Redirect destinations"],
    tone: "standard",
  },
  {
    code: "L4",
    role: "Gate",
    title: "The report stops the release",
    metric: "3 ways",
    status: "CLI, Node.js, Vite",
    chips: ["Exit codes", "JSON report", "Fails the Vite build", "Ardo’s link check"],
    tone: "ecosystem",
  },
] as const;

export function Architecture() {
  return (
    <MonoChapter
      id="architecture"
      label="Architecture"
      title="Four layers, from folder to verdict."
      tone="steel"
      lead={
        <p>
          Everything happens on your disk. Ferrolink starts no server, opens no browser and sends no
          request, so the result depends only on the files you are about to deploy.
        </p>
      }
    >
      <MonoLayerStack
        label="Ferrolink’s layers"
        layers={LAYERS}
        footerText={
          <>
            Phase times from {measured.pages} pages on {measured.threads} threads. The complete run
            above, process start included, took {wholeCheck.time}.
          </>
        }
        footerActions={<Link to="/evidence/parsers/">See the measurements&nbsp;→</Link>}
      />
    </MonoChapter>
  );
}

/** Where the check runs, and what it leaves out. */
const FIT_TERMS = [
  {
    term: "After any generator",
    description: (
      <>
        <code>ferrolink check dist</code> reads whatever folder your build wrote. Set{" "}
        <code>--format json</code> for CI annotations.
      </>
    ),
  },
  {
    term: "Inside a Vite build",
    description: (
      <>
        The plugin checks the finished client output and fails the build, or only warns if you ask.
        Its base path follows Vite’s <code>base</code>.
      </>
    ),
  },
  {
    term: "From Node.js",
    description: `The npm package brings a prebuilt binary for macOS, Linux and Windows, with no Rust toolchain. It needs Node.js ${nodeVersions.join(" or ")}.`,
  },
  {
    term: "For the host you use",
    description:
      "It follows the URL rules that GitHub Pages, Netlify, Cloudflare Pages and most static servers share, and reads Vercel’s redirects and rewrites.",
  },
  {
    term: "The same result offline",
    description:
      "Links to other hosts are counted, not fetched. A slow or unreachable site elsewhere cannot fail your build.",
  },
  {
    term: "What it leaves out",
    description:
      "It does not test whether external addresses are online, run a page’s JavaScript or validate HTML against the full standard.",
  },
];

export function Fit() {
  return (
    <MonoChapter
      id="fit"
      label="Deployment gate"
      title="A broken link stops the deploy."
      lead={
        <p>
          The moment to catch a broken link comes after the generator has written the last page and
          before anything goes online. Put the check there. With issues it exits with 1, and the
          deploy step never runs.
        </p>
      }
    >
      <GateSpecimen />
      <MonoWide>
        <MonoTerms prose columns={3} items={FIT_TERMS} />
      </MonoWide>
      <MonoCredit>
        The JavaScript API and Vite plugin are stable interfaces. The Rust library can change in a
        minor release.{" "}
        <Link to="/reference/node/#api-stability">Read the stability policy&nbsp;→</Link>
      </MonoCredit>
    </MonoChapter>
  );
}

function Provenance() {
  return (
    <MonoSpread layout="balanced">
      <div>
        <h3>Two family engines do the reading</h3>
        <p>
          <a href="https://ferralk.dev">Ferralk</a> finds the files. It is an independent Rust port
          of the matching and walking behavior of{" "}
          <a href="https://github.com/dmtrKovalenko/zlob">zlob</a>.{" "}
          <a href="https://ferroni.dev">Ferroni</a> scans the pages. It continues{" "}
          <a href="https://github.com/kkos/oniguruma">Oniguruma</a>, K. Kosako’s C regex engine, in
          Rust.
        </p>
        <p>
          The search audit reads page heads with{" "}
          <a href="https://crates.io/crates/html5gum">html5gum</a>. The link scanner was measured
          against it, <a href="https://crates.io/crates/lol_html">lol_html</a> and{" "}
          <a href="https://crates.io/crates/html5ever">html5ever</a>.
        </p>
        <p>
          Ferrolink’s command line, library and npm package are{" "}
          <a href="https://github.com/sebastian-software/ferrolink/blob/main/LICENSE">
            {license} licensed
          </a>
          .
        </p>
      </div>
      <MonoPhotograph {...opening} placement="side" />
    </MonoSpread>
  );
}

/** The light closing band: where Ferrolink comes from, who runs on it and who makes it. */
export function Finale() {
  return (
    <MonoEcosystemFinale
      product="ferrolink"
      title="Built to gate Ardo. Ready for any static build."
      lead={
        <p>
          Ferrolink began as the check that Ardo documentation has to pass before a release goes
          online. This site is built with Ardo and passes the same check on every build.
        </p>
      }
      provenance={<Provenance />}
      applicationsLead="Ardo runs its link check on Ferrolink."
    />
  );
}
