import { useState } from "ardo/react";
import {
  MonoFileTree,
  MonoSegmented,
  MonoSourceLines,
  MonoStagePair,
  MonoSubBar,
  MonoWide,
} from "ferramenta-family/monografie";

import code from "../data/highlighted.json";
import { CheckReport } from "./check-report";
import { EvidenceDialog } from "./evidence-dialog";
import { issueLabel, markedLines, samples } from "./home-data";
import "./check-specimens.css";

/* The homepage's specimens: every page, option, issue and count here is real
   output of the published ferrolink package, from app/data/home-samples.json. */

const { example, versions } = samples;

const REPAIRS = ["Use #install", "Use logo.svg", "Include /docs/"];

type ExampleState = (typeof example.states)[number];

function RepairControls({
  state,
  onChange,
}: {
  state: ExampleState;
  onChange: (id: string) => void;
}) {
  function toggle(index: number) {
    const target = example.states.find((candidate) =>
      candidate.repaired.every(
        (value, i) => value === (i === index ? !state.repaired[i] : state.repaired[i]),
      ),
    );
    if (target) onChange(target.id);
  }
  return (
    <div className="fl-repairs" role="group" aria-label="Individual fixes">
      {REPAIRS.map((label, index) => (
        <label key={label}>
          <input
            type="checkbox"
            checked={state.repaired[index]}
            onChange={() => {
              toggle(index);
            }}
          />
          {label}
        </label>
      ))}
    </div>
  );
}

/** The rest of the example build, one click away. */
function ExampleFiles() {
  return (
    <div className="fl-actions">
      <EvidenceDialog
        action="Show the other files"
        title="The rest of the build"
        subtitle="The two files the page’s links should lead to."
      >
        {example.files.map(({ path }, index) => (
          <div key={path} className="fl-file">
            <h4>{path}</h4>
            <MonoSourceLines lines={code.files[index] ?? []} />
          </div>
        ))}
      </EvidenceDialog>
    </div>
  );
}

/** One page with three small mistakes, before and after fixing them. */
export function ExampleSpecimen() {
  const [id, setId] = useState("before");
  const stateIndex = example.states.findIndex((entry) => entry.id === id);
  const current = example.states[stateIndex];
  if (!current) throw new Error("The example sample has no builds.");
  return (
    <MonoWide className="fl-stage">
      <div className="fl-toggles">
        <MonoSegmented
          label="Build"
          value={current.id}
          options={[
            { value: "before", label: "Before the fix" },
            { value: "after", label: "After the fix" },
          ]}
          onChange={setId}
        />
        <RepairControls state={current} onChange={setId} />
      </div>
      <MonoStagePair
        leftTitle="The page, as built"
        leftMeta="index.html"
        leftBody={
          <MonoSourceLines
            lines={code.pages[stateIndex] ?? []}
            marked={markedLines(current.issues)}
          />
        }
        rightTitle={issueLabel(current.summary.issues)}
        rightMeta="report.issues"
        rightBody={<CheckReport issues={current.issues} summary={current.summary} />}
        caption={
          <>
            Checked with <code>siteUrl: "{example.siteUrl}"</code>. The build also holds a guide and
            a logo.
          </>
        }
      />
      <ExampleFiles />
    </MonoWide>
  );
}

const VERSION_LABELS: Record<string, string> = {
  every: "Check every page",
  exclude: "Skip the archive",
  assume: "Accept the separate deployment",
};

type VersionState = (typeof versions.states)[number];

/** A versioned site with an archive, checked three ways. */
export function VersionsSpecimen() {
  const [id, setId] = useState("every");
  const current = versions.states.find((entry) => entry.id === id) ?? versions.states[0];
  if (!current) throw new Error("The versions sample has no checks.");
  return (
    <MonoWide className="fl-stage">
      <MonoSubBar
        label="Check"
        value={current.id}
        options={versions.states.map((entry) => ({
          id: entry.id,
          label: VERSION_LABELS[entry.id] ?? entry.id,
        }))}
        onChange={setId}
        link={{ href: "/reference/cli/#usage", label: "Options in the CLI reference" }}
      />
      <MonoStagePair
        leftTitle="The check, in Node.js"
        leftMeta="check()"
        leftBody={<MonoSourceLines lines={code.calls[versions.states.indexOf(current)] ?? []} />}
        rightTitle={issueLabel(current.summary.issues)}
        rightMeta="report.issues"
        rightBody={<CheckReport issues={current.issues} summary={current.summary} />}
        caption={
          <>
            Version 2 is current, version 1 is an archive with an old link, and version 0 is listed
            in <code>versions.json</code> but deployed somewhere else.
          </>
        }
      />
      <div className="fl-actions">
        <EvidenceDialog
          action="Show the build"
          title="The versioned build"
          subtitle="Its files, the host’s redirects and Ardo’s version list."
        >
          <VersionFiles current={current} />
        </EvidenceDialog>
      </div>
    </MonoWide>
  );
}

/** What the chosen check does with one file of the build. */
function fileStatus(path: string, current: VersionState) {
  if (current.issues.some((issue) => issue.source === path)) return "Issue";
  return path.startsWith("v1/") && current.id !== "every" ? "Excluded" : "In build";
}

function VersionFiles({ current }: { current: VersionState }) {
  return (
    <>
      <div className="fl-file">
        <h4>The build</h4>
        <MonoFileTree
          label="Versioned files"
          files={versions.files.map((path) => ({ path, status: fileStatus(path, current) }))}
        />
      </div>
      <div className="fl-file">
        <h4>_redirects</h4>
        <MonoSourceLines
          lines={versions.redirects
            .trimEnd()
            .split("\n")
            .map((text) => ({ tokens: [{ text }] }))}
          marked={markedLines(current.issues, "_redirects")}
        />
      </div>
      <div className="fl-file">
        <h4>versions.json</h4>
        <MonoSourceLines
          lines={code.manifest}
          marked={markedLines(current.issues, "versions.json")}
        />
      </div>
    </>
  );
}
