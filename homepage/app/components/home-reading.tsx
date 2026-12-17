import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoAside,
  MonoAsides,
  MonoCard,
  MonoChapter,
  MonoCredit,
  MonoDisclosure,
  MonoSourceLines,
  MonoTable,
  MonoWide,
} from "ferramenta-family/monografie";
import {
  audit,
  versions as cards,
  paths as panel,
  repair,
} from "ferramenta-family/photography/ferrolink";

import code from "../data/highlighted.json";
import { auditComparison } from "../data/site.json";
import { ExampleSpecimen, PathsSpecimen, VersionsSpecimen } from "./check-specimens";
import { samples, spelled } from "./home-data";

/* The homepage's reading chapters: what a broken reference is, a failed
   check, host paths, and old versions with their deployment files. */

const { paths, versions } = samples;
/** The one issue left once both rules for old versions are in place. */
const kept = versions.states.at(-1)?.issues[0];

export function Example() {
  return (
    <MonoChapter
      id="example"
      label="Repair a page"
      title="Three small mistakes. One failed check."
      photo={{ ...repair, position: "right" }}
      lead={
        <>
          <p>
            The installation guide still exists. Its heading now has the ID <code>install</code>,
            the logo has a new file name and the whole site lives under <code>/docs/</code>.
          </p>
          <p>
            Fix one reference at a time. Watch the line numbers and the report change together. In
            CI, a single remaining issue makes the check exit with code 1.
          </p>
        </>
      }
    >
      <ExampleSpecimen />
      <MonoCredit>
        <Link to="/guide/getting-started/">Run the check on your own build&nbsp;→</Link>
      </MonoCredit>
    </MonoChapter>
  );
}

/** The four kinds of reference the check follows. */
function WhatItReads() {
  return (
    <MonoAsides>
      <MonoAside
        label="Links and assets"
        links={
          <Link to="/reference/cli/#what-it-checks">
            Every element and attribute it reads&nbsp;→
          </Link>
        }
      >
        <p>
          Every address a page points at: links, images and responsive images, scripts, stylesheets,
          video posters, embedded frames and the preview image a social network shows.
        </p>
      </MonoAside>
      <MonoAside label="Anchors">
        <p>
          The part after the #. It must name an element on the target page, so a link lands on the
          section it promises.
        </p>
      </MonoAside>
      <MonoAside label="The site’s path">
        <p>
          On a site served under a folder such as <code>/docs/</code>, a link that forgets the
          folder works on your laptop and fails online.
        </p>
      </MonoAside>
      <MonoAside label="Deployment files">
        <p>
          Ardo’s <code>versions.json</code> and the redirect rules in <code>_redirects</code> and{" "}
          <code>vercel.json</code>, whose destinations are links too.
        </p>
      </MonoAside>
    </MonoAsides>
  );
}

export function Explainer() {
  return (
    <MonoChapter
      id="overview"
      label="What gets checked"
      bridge="The page above is the HTML a build wrote, and that is what Ferrolink reads."
      title="Follow the links your build actually wrote."
      lead={
        <>
          A site generator turns Markdown into HTML, assigns heading IDs and rewrites asset paths.
          Ferrolink reads that final folder before you deploy. It checks local destinations without
          starting a server. It counts links to other hosts without fetching them.
        </>
      }
    >
      <WhatItReads />
    </MonoChapter>
  );
}

export function Paths() {
  return (
    <MonoChapter
      id="paths"
      label="URL resolution"
      bridge="Before a link can be checked, it has to lead to a file."
      title="Where does /guide lead?"
      photo={{ ...panel, position: "left" }}
      lead={
        <>
          <p>
            Under <code>/docs/</code>, the link <code>/guide</code> leaves the site. Even a capital
            G can break a link that worked on your laptop. Ferrolink compares names exactly.
          </p>
          <p>
            A trailing slash points to the folder’s <code>index.html</code>. Otherwise Ferrolink
            tries the exact file, then adds <code>.html</code>, then looks for a folder index.
            Compare {spelled(paths.links.length)} links to {spelled(paths.files.length)} files
            below.
          </p>
        </>
      }
    >
      <PathsSpecimen />
      <MonoCredit>
        <Link to="/reference/cli/#how-urls-map-to-files">How addresses map to files&nbsp;→</Link>
      </MonoCredit>
    </MonoChapter>
  );
}

export function Versions() {
  return (
    <MonoChapter
      id="versions"
      label="Deployment rules"
      bridge="Not every path belongs to the build you are about to release."
      title="Keep the archive. Check the release."
      photo={{ ...cards, position: "right" }}
      lead={
        <>
          <p>
            Use <code>exclude</code> to skip outgoing links in old pages. Ferrolink still checks
            anchors when current pages link into the archive. Use <code>assumePresent</code> for
            paths served by another deployment.
          </p>
          <p>
            Try both rules below.{" "}
            {kept && (
              <>
                One failure remains. The redirect in <code>{kept.source}</code> sends visitors to{" "}
                <code>{kept.href}</code>, which is missing from this build.
              </>
            )}
          </p>
        </>
      }
    >
      <VersionsSpecimen />
      <MonoCredit>
        <Link to="/reference/cli/#usage">Options for archived and separate versions&nbsp;→</Link>
      </MonoCredit>
    </MonoChapter>
  );
}

function SupportCell({ supported }: { supported: boolean }) {
  return (
    <td>
      <span aria-hidden="true">{supported ? "✓" : "—"}</span>
      <span className="mono-visually-hidden">{supported ? "Supported" : "Gap"}</span>
    </td>
  );
}

function AuditComparisonTable() {
  return (
    <MonoWide>
      <MonoCredit>✓ Supported · — Gap</MonoCredit>
      <MonoTable className="fl-audit-comparison" caption="Ferrolink and Search Quality Kit">
        <thead>
          <tr>
            {auditComparison.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        {auditComparison.groups.map(({ name, rows }) => (
          <tbody key={name}>
            <tr className="fl-audit-group">
              <th scope="rowgroup" colSpan={3}>
                {name}
              </th>
            </tr>
            {rows.map(({ capability, ferrolink, kit }) => (
              <tr key={capability}>
                <th scope="row">{capability}</th>
                <SupportCell supported={ferrolink} />
                <SupportCell supported={kit} />
              </tr>
            ))}
          </tbody>
        ))}
      </MonoTable>
    </MonoWide>
  );
}

export function SearchAudit() {
  return (
    <MonoChapter
      id="audit"
      label="Search visibility"
      bridge="A page that every link reaches can still ask search engines to leave it out."
      title="Should this page be indexed?"
      photo={{ ...audit, position: "left" }}
      lead={
        <>
          <p>
            A sitemap lists a page for discovery. A <code>noindex</code> tag asks search engines to
            leave it out. Both files can be valid on their own and still contradict each other.
          </p>
          <p>
            Run the Rust CLI from a repository checkout to catch conflicting canonicals, blocked
            sitemap URLs and missing pages. Include the deployment path in the public URL. JSON
            reports give CI the rule, file and line.
          </p>
        </>
      }
    >
      <MonoCard title="Audit a build in CI">
        <MonoSourceLines lines={code.audit} />
      </MonoCard>
      <MonoDisclosure summary="Compare Ferrolink with Search Quality Kit">
        <AuditComparisonTable />
      </MonoDisclosure>
      <MonoCredit>
        Ferrolink coverage describes the source tree.{" "}
        <Link to="/reference/cli/#audit-a-static-build-for-search">
          Audit CLI and comparison sources&nbsp;→
        </Link>
      </MonoCredit>
    </MonoChapter>
  );
}
