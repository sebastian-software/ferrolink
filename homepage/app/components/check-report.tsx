import type { ReactNode } from "ardo/react";

import { capitalized, counted, type Issue, kindLabel, type samples } from "./home-data";
import "./check-specimens.css";

/* What a check prints, from the issues and counts in app/data/home-samples.json. */

type Summary = Pick<
  (typeof samples.example.states)[number]["summary"],
  "externalLinks" | "internalLinks" | "pages"
>;

function IssueLine({ issue }: { issue: Issue }) {
  return (
    <li>
      <span className="fl-line">line {issue.line}</span>
      <b>{kindLabel(issue.kind)}</b>
      <code>
        {issue.href}
        {issue.target !== issue.href && <> → {issue.target}</>}
      </code>
    </li>
  );
}

/** A check's issues, grouped by file as the command line groups them, then what it counted. */
export function CheckReport({ issues, summary }: { issues: readonly Issue[]; summary: Summary }) {
  const sources = [...new Set(issues.map(({ source }) => source))];
  return (
    <div className="fl-report">
      {issues.length === 0 && <p className="fl-clear">Every reference resolves.</p>}
      {sources.map((source) => (
        <div key={source}>
          <p className="fl-source">{source}</p>
          <ul className="fl-issues">
            {issues
              .filter((issue) => issue.source === source)
              .map((issue) => (
                <IssueLine key={`${String(issue.line)}:${issue.href}`} issue={issue} />
              ))}
          </ul>
        </div>
      ))}
      <p className="fl-counts">
        {capitalized(counted(summary.pages, "page", "pages"))},{" "}
        {counted(summary.internalLinks, "reference", "references")} inside the site
        {summary.externalLinks > 0 && (
          <>, {counted(summary.externalLinks, "external URL", "external URLs")}, not fetched</>
        )}
      </p>
    </div>
  );
}

/** A command and what it printed, line by line, with its exit code. */
export function Terminal({
  command,
  output,
  exitCode,
  children,
}: {
  command: string;
  output: readonly string[];
  exitCode: number;
  children?: ReactNode;
}) {
  return (
    <div className="fl-terminal">
      <pre>
        <code>
          <b>$ {command}</b>
          {"\n\n"}
          {output.join("\n")}
        </code>
      </pre>
      <p className="fl-exit" data-failed={exitCode === 0 ? undefined : ""}>
        Exit code {exitCode}
        {children}
      </p>
    </div>
  );
}
