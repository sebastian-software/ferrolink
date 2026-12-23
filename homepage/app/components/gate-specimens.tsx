import { useState } from "ardo/react";
import { MonoSourceLines, MonoStagePair, MonoSubBar, MonoWide } from "ferramenta-family/monografie";

import code from "../data/highlighted.json";
import { Terminal } from "./check-report";
import { samples } from "./home-data";
import "./check-specimens.css";

/* The two command-line specimens: real output and exit codes of this
   repository's ferrolink, from app/data/home-samples.json. */

const { audit, example, gate } = samples;

/** A CI job, and what its check step prints for the example build. */
export function GateSpecimen() {
  const [id, setId] = useState("before");
  const current = gate.find((entry) => entry.id === id) ?? gate[0];
  if (!current) throw new Error("The gate sample has no runs.");
  return (
    <MonoWide className="fl-stage">
      <MonoSubBar
        label="Build"
        options={gate}
        value={current.id}
        onChange={setId}
        link={{ href: "/guide/getting-started/", label: "Set up the check" }}
      />
      <MonoStagePair
        leftTitle="The job’s steps"
        leftMeta="GitHub Actions"
        leftBody={<MonoSourceLines lines={code.workflow} />}
        rightTitle="What the check prints"
        rightMeta="ferrolink check"
        rightBody={
          <Terminal
            command={`ferrolink check dist --site-url ${example.siteUrl}`}
            output={current.output}
            exitCode={current.exitCode}
          >
            {current.exitCode === 0 ? ": the job goes on to deploy." : ": the job stops here."}
          </Terminal>
        }
        caption="The same example build as at the top of this page, checked on the command line. Only the run time is left out."
      />
    </MonoWide>
  );
}

/** A sitemap that contradicts the pages and crawl rules, and what the audit prints. */
export function AuditSpecimen() {
  const marked = audit.output.flatMap((line) => {
    const direct = /^sitemap\.xml:(\d+)/.exec(line)?.[1] ?? /sitemap\.xml:(\d+)/.exec(line)?.[1];
    return direct === undefined ? [] : [Number(direct)];
  });
  return (
    <MonoStagePair
      leftTitle="The sitemap, as built"
      leftMeta="sitemap.xml"
      leftBody={<MonoSourceLines lines={code.sitemap} marked={marked} />}
      rightTitle="What the audit prints"
      rightMeta="ferrolink audit"
      rightBody={
        <Terminal
          command={`ferrolink audit dist --site-url ${audit.siteUrl}`}
          output={audit.output}
          exitCode={audit.exitCode}
        />
      }
      caption={
        <>
          In this build, <code>robots.txt</code> disallows <code>/internal/</code>, the beta page is
          marked <code>noindex</code> and there is no pricing page.
        </>
      }
    />
  );
}
