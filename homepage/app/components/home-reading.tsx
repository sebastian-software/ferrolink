import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoCapabilityGrid,
  MonoChapter,
  MonoTableViewport,
  MonoWide,
} from "ferramenta-family/monografie";
import {
  audit,
  versions as cards,
  paths as panel,
  repair,
} from "ferramenta-family/photography/ferrolink";

import { auditComparison } from "../data/site.json";
import { ExampleSpecimen, VersionsSpecimen } from "./check-specimens";
import { CheckWorkbench } from "./check-workbench";
import { EvidenceDialog } from "./evidence-dialog";
import { AuditSpecimen } from "./gate-specimens";
import { samples } from "./home-data";

/* The homepage's reading chapters: a failed check, what gets checked, the
   workbench, old versions with their deployment files, and the search audit. */

/** The one issue left once both rules for old versions are in place. */
const kept = samples.versions.states.at(-1)?.issues[0];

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
            A small reorganization breaks links quietly. In this build the installation heading has
            a new ID, the logo has a new file name and the site has moved under <code>/docs/</code>.
            Every page still opens, and nothing on it looks wrong.
          </p>
          <p>
            Ferrolink names each reference that no longer resolves, with its file, line and reason.
            Fix them one at a time and watch the report change.
          </p>
        </>
      }
    >
      <ExampleSpecimen />
    </MonoChapter>
  );
}

const CAPABILITIES = [
  {
    tag: "Anchors",
    title: "Find the heading that moved",
    summary:
      "A #fragment has to name an element on its target page, across every page of the build.",
    meta: "id and <a name>",
    href: "#anchors",
  },
  {
    tag: "Assets",
    title: "Miss no image or script",
    summary:
      "Scripts, stylesheets, responsive images, posters and social previews all have to exist.",
    meta: "src, srcset, og:image",
    href: "#assets",
  },
  {
    tag: "Base path",
    title: "Catch links that leave the site",
    summary:
      "A link that forgets /docs/ can work on your laptop and fail online. The report says so.",
    meta: "outside base",
    href: "#paths",
  },
  {
    tag: "Redirects",
    title: "Check the host’s rules, too",
    summary:
      "Redirects for Netlify, Cloudflare Pages and Vercel have to lead to a page that exists.",
    meta: "_redirects, vercel.json",
    href: "#redirects",
  },
  {
    tag: "Versions",
    title: "Leave old releases in peace",
    summary:
      "Skip the links inside an archive while links into it are still checked, anchors included.",
    meta: "exclude, assumePresent",
    href: "#versions",
  },
  {
    tag: "Search audit",
    title: "Compare the sitemap with the pages",
    summary:
      "Sitemaps, canonicals, noindex and robots.txt are read together, before a crawler does.",
    meta: "ferrolink audit",
    href: "#audit",
  },
];

export function Overview() {
  return (
    <MonoChapter
      id="overview"
      label="What gets checked"
      title="Check the site your readers will get."
      lead={
        <p>
          Your readers never see your Markdown. A generator turns it into HTML, assigns heading IDs
          and rewrites asset paths, and each step can change where a link leads. So Ferrolink reads
          the finished output instead of the source.
        </p>
      }
    >
      <MonoCapabilityGrid items={CAPABILITIES} label="What Ferrolink checks" />
    </MonoChapter>
  );
}

export function Workbench() {
  return (
    <MonoChapter
      id="workbench"
      label="Workbench"
      title="Resolved like a browser. Served like your host."
      photo={{ ...panel, position: "right" }}
      lead={
        <>
          <p>
            Whether a link works depends on two things: how a browser reads the address and which
            file the host sends back. Ferrolink follows both sets of rules, down to{" "}
            <code>base href</code>, relative paths and letter case.
          </p>
          <p>
            Each tab holds a file from a small documentation build and the report the published
            package gives for it.
          </p>
        </>
      }
    >
      <CheckWorkbench />
    </MonoChapter>
  );
}

export function Versions() {
  return (
    <MonoChapter
      id="versions"
      label="Archived versions"
      title="Keep the archive. Check the release."
      photo={{ ...cards, position: "left" }}
      lead={
        <>
          <p>
            A versioned documentation site keeps old releases online. Their pages link to things
            that have since moved, and some come from a different build. Check everything and the
            report fills with issues nobody will fix.
          </p>
          <p>
            Two rules draw the line. <code>exclude</code> skips the links inside archived pages.{" "}
            <code>assumePresent</code> accepts links to paths another deployment serves.{" "}
            {kept && (
              <>
                With both in place, the one real mistake is left: a redirect in{" "}
                <code>{kept.source}</code> to a page that is missing.
              </>
            )}
          </p>
        </>
      }
    >
      <VersionsSpecimen />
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
    <MonoTableViewport aria-label="Ferrolink and Search Quality Kit">
      <table className="mono-table fl-audit-comparison">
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
      </table>
    </MonoTableViewport>
  );
}

export function SearchAudit() {
  return (
    <MonoChapter
      id="audit"
      label="Search audit"
      title="Find the noindex page in your sitemap."
      photo={{ ...audit, position: "right" }}
      lead={
        <>
          <p>
            A sitemap asks search engines to visit a page. A <code>noindex</code> tag asks them to
            leave it out. Each file looks fine when you read it alone, so nobody notices that they
            disagree.
          </p>
          <p>
            <code>ferrolink audit</code> reads the sitemap, <code>robots.txt</code> and the head of
            every built page together, offline. It is part of the Rust command line. JSON output
            gives CI a stable code for each finding.
          </p>
        </>
      }
    >
      <MonoWide className="fl-stage">
        <AuditSpecimen />
        <div className="fl-actions">
          <EvidenceDialog
            action="Compare with Search Quality Kit"
            title="Ferrolink and Search Quality Kit"
            subtitle="✓ means supported, — marks a gap. Ferrolink’s column describes the current source tree."
          >
            <AuditComparisonTable />
          </EvidenceDialog>
          <Link to="/reference/cli/#audit-a-static-build-for-search">
            Every audit check and its sources&nbsp;→
          </Link>
        </div>
      </MonoWide>
    </MonoChapter>
  );
}
