import { type ReactNode, useState } from "ardo/react";
import {
  MonoFileTree,
  type MonoSourceLine,
  MonoSourceLines,
  MonoStagePair,
  MonoSubBar,
  MonoWorkbench,
} from "ferramenta-family/monografie";

import code from "../data/highlighted.json";
import { CheckReport } from "./check-report";
import {
  capitalized,
  type Issue,
  issueLabel,
  kindLabel,
  markedLines,
  samples,
  spelled,
} from "./home-data";
import "./check-specimens.css";

/* The workbench: one built file and one report per tab, all from
   app/data/home-samples.json. The tab ids are published homepage anchors. */

const { paths, workbench } = samples;

type Case = {
  id: string;
  label: string;
  path: string;
  issues: Issue[];
  summary: { externalLinks: number; internalLinks: number; issues: number; pages: number };
};
type CaseStageProps = {
  /** Names the choice for assistive technology. */
  label: string;
  title: string;
  cases: readonly Case[];
  sources: readonly MonoSourceLine[][];
  caption: ReactNode;
  link: { href: string; label: string };
};

/** One file on the left, what the check says about it on the right. */
function CaseStage({ label, title, cases, sources, caption, link }: CaseStageProps) {
  const [selected, setSelected] = useState(cases[0]?.id ?? "");
  const index = cases.findIndex((entry) => entry.id === selected);
  const current = cases[index];
  if (!current) throw new Error(`The ${label} sample has no cases.`);
  return (
    <div className="fl-tab">
      <MonoSubBar
        label={label}
        options={cases}
        value={current.id}
        onChange={setSelected}
        link={link}
      />
      <MonoStagePair
        leftTitle={title}
        leftMeta={current.path}
        leftBody={
          <MonoSourceLines lines={sources[index] ?? []} marked={markedLines(current.issues)} />
        }
        rightTitle={issueLabel(current.summary.issues)}
        rightMeta="report.issues"
        rightBody={<CheckReport issues={current.issues} summary={current.summary} />}
        caption={caption}
      />
    </div>
  );
}

/** Links as written, and what the check said about each. */
function PathsStage() {
  const found = paths.links.filter(({ kind }) => kind === null).length;
  return (
    <MonoStagePair
      leftTitle="Files in the build"
      leftMeta="served under /docs/"
      leftBody={
        <MonoFileTree
          label="Deployment files"
          files={paths.files.map((path) => ({
            path,
            status: path === "index.html" ? "Source" : "Target",
          }))}
        />
      }
      rightTitle={capitalized(`${spelled(paths.links.length)} links, ${spelled(found)} found`)}
      rightMeta="index.html"
      rightBody={
        <ul className="fl-verdicts">
          {paths.links.map(({ href, kind }) => (
            <li key={href} data-found={kind === null ? "" : undefined}>
              <code>{href}</code>
              <span>{kind === null ? "found" : kindLabel(kind)}</span>
            </li>
          ))}
        </ul>
      }
      caption={
        <>
          A trailing slash serves the folder’s <code>index.html</code>. Otherwise the exact file
          wins, then <code>.html</code>, then the folder index. Letter case has to match, even if
          your laptop’s disk ignores it.{" "}
          <a href="/reference/cli/#how-urls-map-to-files">How URLs map to files</a>
        </>
      }
    />
  );
}

const TABS = [
  {
    id: "anchors",
    label: "Anchors",
    meta: "#fragment → id",
    content: (
      <CaseStage
        label="Guide page"
        title="A guide, as built"
        cases={workbench.anchors}
        sources={code.anchors}
        caption={
          <>
            The reference page renamed its heading, so its ID is now <code>exit-codes</code>. The
            page still opens and only the jump is broken. Links within the page are checked too, and{" "}
            <code>#top</code> always resolves.
          </>
        }
        link={{ href: "/reference/cli/#what-it-checks", label: "What gets checked" }}
      />
    ),
  },
  {
    id: "assets",
    label: "Assets",
    meta: "srcset, og:image, poster",
    content: (
      <CaseStage
        label="Release page"
        title="A release page, as built"
        cases={workbench.assets}
        sources={code.assets}
        caption="A responsive image, a social preview and a video poster are missing. None of them shows up as a broken link while you click through the page. The draft image in the comment and the script is ignored, as a browser ignores it."
        link={{ href: "/reference/cli/#what-it-checks", label: "Every element it reads" }}
      />
    ),
  },
  {
    id: "paths",
    label: "Base path and hosts",
    meta: "URL → file",
    content: <PathsStage />,
  },
  {
    id: "redirects",
    label: "Redirects",
    meta: "rule → destination",
    content: (
      <CaseStage
        label="Redirect file"
        title="The host’s rules"
        cases={workbench.redirects}
        sources={code.redirects}
        caption="One rule sends visitors to a page that no longer exists. Destinations with placeholders and external targets are left to the host."
        link={{ href: "/reference/cli/#what-it-checks", label: "Deployment files" }}
      />
    ),
  },
];

export function CheckWorkbench() {
  return <MonoWorkbench label="What a check finds" tabs={TABS} />;
}
