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
            A small reorganization breaks links quietly. In this build the installation guide still
            exists, but its heading now has the ID <code>install</code>, the logo has a new file
            name and the whole site has moved under <code>/docs/</code>. Each page still opens, and
            nothing on it looks wrong.
          </p>
          <p>
            Ferrolink reports every reference that no longer resolves, with its file, line and
            reason: a missing file, a missing anchor, or a link that leaves the site’s folder. Fix
            one reference at a time below and watch the report change with it. In CI, a single
            remaining issue makes the check exit with code 1.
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

export function Explainer() {
  return (
    <MonoChapter
      id="overview"
      label="What gets checked"
      bridge="The page above is the HTML a build wrote, and that is what Ferrolink reads."
      title="Follow the links your build actually wrote."
      lead={
        <>
          <p>
            Your readers never see your Markdown. A site generator turns it into HTML, assigns
            heading IDs and rewrites asset paths, and each of those steps can change where a link
            leads. A link that looks right in the source can still point at an ID the generator
            never wrote.
          </p>
          <p>
            Ferrolink reads the finished output folder before you deploy, every page in parallel. It
            resolves each address the way a browser does and maps it to a file the way a static host
            does, without starting a server. Links to other hosts are counted, not fetched, so the
            check runs offline. These are the references it follows.
          </p>
        </>
      }
    >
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
            Every address a page points at: links, images and responsive images, scripts,
            stylesheets, video posters, embedded frames and the preview image a social network
            shows. Links inside comments, scripts and styles are ignored, as a browser ignores them.
          </p>
        </MonoAside>
        <MonoAside label="Anchors">
          <p>
            The part after the #. It must name an element’s <code>id</code>, or an{" "}
            <code>&lt;a name&gt;</code>, on the target page, so a link lands on the section it
            promises. <code>#top</code> and text fragments always resolve.
          </p>
        </MonoAside>
        <MonoAside label="The site’s path">
          <p>
            On a site served under a folder such as <code>/docs/</code>, a link that forgets the
            folder works on your laptop and fails online. Ferrolink reports such a link as outside
            base.
          </p>
        </MonoAside>
        <MonoAside label="Deployment files">
          <p>
            Ardo’s <code>versions.json</code> and the redirect rules in <code>_redirects</code> and{" "}
            <code>vercel.json</code>. Their destinations are links too, so they are checked like any
            link on a page.
          </p>
        </MonoAside>
      </MonoAsides>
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
            A link can work on your laptop and fail once the site is online. Under{" "}
            <code>/docs/</code>, the link <code>/guide</code> leaves the site. A link to{" "}
            <code>/Guide</code> may open from a local disk that ignores case and break on a host
            that doesn’t.
          </p>
          <p>
            Ferrolink follows the rules GitHub Pages, Netlify, Cloudflare Pages and most static
            servers share. A trailing slash points to the folder’s <code>index.html</code>.
            Otherwise the exact file wins, then the name with <code>.html</code>, then a folder
            index, and names must match exactly. Compare {spelled(paths.links.length)} links to{" "}
            {spelled(paths.files.length)} files below.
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
            A versioned documentation site keeps old versions online. Their pages still link to
            things that have since moved, and some versions come from a different build. Check
            everything and the report fills with issues nobody will fix.
          </p>
          <p>
            Two rules draw the line. <code>exclude</code> skips the links inside archived pages, yet
            anchors are still checked when current pages link into the archive.{" "}
            <code>assumePresent</code> accepts links to paths another deployment serves. Try both
            below.{" "}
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
            leave it out. Both files can be valid on their own and still contradict each other, and
            neither one shows the conflict when you read it alone.
          </p>
          <p>
            The audit in the Rust CLI reads the sitemap, <code>robots.txt</code> and the head of
            every built page, offline. It reports canonicals that point to missing or non-indexable
            pages, sitemap URLs that <code>robots.txt</code> blocks for Googlebot, and sitemap
            entries with no file in the build. Run it from a repository checkout with the public
            URL, deployment path included. JSON reports give CI a stable code, the file and the
            line.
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
