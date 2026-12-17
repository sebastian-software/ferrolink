import { ArdoLink as Link } from "ardo/runtime";
import { MonoChapter, MonoCredit, MonoTerms, MonoWide } from "ferramenta-family/monografie";
import { scan } from "ferramenta-family/photography/ferrolink";

import { license, nodeVersions, version } from "../data/site.json";
import { ardo, lowerFirst, samples } from "./home-data";
import { ParserComparison } from "./parser-comparison";

/* The homepage's engine chapters: how pages are read, and where Ferrolink fits. */

const { measured, tasks } = samples.speed;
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
    <>
      <h3>How this was measured</h3>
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
        The current release, {version}, has not been measured against the tokenizers: they were
        removed from the code once the decision was made.
      </p>
    </>
  );
}

export function Scanner() {
  return (
    <MonoChapter
      id="scanner"
      label="Inside the scanner"
      bridge="Before any link is checked, every page has to be read."
      title="Two expressions read the page."
      tone="graphite"
      photo={{ ...scan, position: "right" }}
      lead={
        <>
          <p>
            A link checker needs only part of each page: the tags that carry addresses and the IDs
            that anchors land on. A complete HTML tokenizer reads everything else as well.
          </p>
          <p>
            Ferrolink reads less. Ferralk finds the files, and Ferroni scans the pages in parallel
            with two regular expressions. One finds comments and start tags, the second extracts
            attributes such as <code>href</code> and <code>id</code> from the tags that matter. On
            one thread, this scanner finished ahead of all three tokenizers below. Across all cores,
            finding files and checking references take time too.{" "}
            {aheadOnAllCores.length > 0 && (
              <>In that run, {aheadOnAllCores.join(" and ")} finished slightly ahead.</>
            )}
          </p>
        </>
      }
    >
      <MonoWide>
        <ParserComparison
          after={
            <p>
              The full comparison also covers broken markup, how the patterns were tuned and three
              fixes to Ferroni that came out of it.{" "}
              <Link to="/evidence/parsers/">Every table, its method and its limits&nbsp;→</Link>
            </p>
          }
          conditions={<Conditions />}
        />
      </MonoWide>
      <p>
        On markup with an unclosed quote, the expressions pick up at the next tag where a browser
        would not, and they decode only the character references that occur in addresses. On both
        builds of the Ardo documentation that were measured, every scanner reported the same issues.
      </p>
    </MonoChapter>
  );
}

/** Where Ferrolink fits, and what it leaves out. */
const FIT_TERMS = [
  {
    term: "On the command line",
    description: (
      <>
        <code>cargo install --locked ferrolink</code>, then <code>ferrolink check dist</code> after
        any static site generator. JSON output is there for CI annotations.
      </>
    ),
  },
  {
    term: "In Node.js",
    description: (
      <>
        <code>npm install --save-dev ferrolink</code> brings a prebuilt native binary for macOS,
        Linux and Windows, without a Rust toolchain. It needs Node.js {nodeVersions.join(" or ")}.
      </>
    ),
  },
  {
    term: "In a Vite build",
    description: (
      <>
        The plugin checks the finished client output once the build is complete and fails the build
        when it finds issues, or only warns if you ask. Its base path follows Vite’s{" "}
        <code>base</code>, and pages that frameworks render in <code>buildApp</code> are checked
        after they are written.
      </>
    ),
  },
  {
    term: "In Ardo",
    description: (
      <>
        <a href={ardo.docs}>Ardo</a>, {lowerFirst(ardo.what)}, runs its link check on Ferrolink.
        This site is built with Ardo, and its build fails on any issue the check finds.
      </>
    ),
  },
  {
    term: "Not included",
    description:
      "Fetching external addresses to see whether they are online, running a page’s JavaScript, or validating HTML against the full standard.",
  },
  {
    term: "License",
    description: `${license}, for the command line, the library and the npm package.`,
  },
];

export function Fit() {
  return (
    <MonoChapter
      id="fit"
      label="Integration"
      bridge="The same engine runs on the command line, in Node.js and in Vite."
      title="Check once the files are on disk."
      align="end"
      lead={
        <>
          <p>
            A broken link is easiest to fix before anyone follows it. The moment to catch it comes
            after the generator has written the last page and before anything is deployed.
          </p>
          <p>
            Ferrolink runs at that point in whichever form your build uses: a command after any
            static site generator, a call from Node.js, or a Vite plugin that fails the build. It
            checks what is on disk and nothing more, so the list below also says what it leaves out.
          </p>
        </>
      }
    >
      <MonoWide>
        <MonoTerms prose columns={2} items={FIT_TERMS} />
      </MonoWide>
      <MonoCredit>
        The JavaScript API and Vite plugin are stable interfaces. The Rust library can change in a
        minor release.{" "}
        <Link to="/reference/node/#api-stability">Read the stability policy&nbsp;→</Link>
      </MonoCredit>
    </MonoChapter>
  );
}
