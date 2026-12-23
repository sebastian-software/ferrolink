import { type ReactNode, useState } from "ardo/react";
import {
  MonoRaceChart,
  type MonoRaceRow,
  MonoSegmented,
  MonoTableViewport,
} from "ferramenta-family/monografie";

import { EvidenceDialog } from "./evidence-dialog";
import { samples } from "./home-data";
import "./check-specimens.css";

/* Time for the same work, relative to Ferrolink's Ferroni scanner, from the
   published tables in docs/parsers.md via app/data/home-samples.json. */

const { speed } = samples;
type TaskId = "check" | "scan";
const isTask = (value: string): value is TaskId => value === "check" || value === "scan";

/** The task in words, in the order of the toggles. */
const TASKS: Record<TaskId, { label: string; phrase: string }> = {
  scan: {
    label: "Read every page, one thread",
    phrase: "reading every page on one thread",
  },
  check: {
    label: "The whole check, all cores",
    phrase: `the whole check on ${String(speed.measured.threads)} threads`,
  },
};
const ORDER: TaskId[] = ["scan", "check"];
/** What each tokenizer is, from the table in docs/parsers.md. */
const SUBS: Record<string, string> = {
  html5gum: "WHATWG tokenizer",
  lol_html: "HTML rewriter",
  html5ever: "Servo’s tokenizer",
};

function task(id: TaskId) {
  const found = speed.tasks.find((entry) => entry.id === id);
  if (!found) throw new Error(`The parser data has no ${id} task.`);
  return found;
}

const time = (value: number) => `${value.toLocaleString("en-US", { maximumFractionDigits: 1 })} ms`;

function rowsFor(id: TaskId): MonoRaceRow[] {
  const { ferroni, rows } = task(id);
  return [
    { id: "ferroni", label: "Ferrolink", sub: `Ferroni · ${time(ferroni)}`, value: 1, own: true },
    ...rows.map((row) => ({
      id: row.id,
      label: row.id,
      sub: `${SUBS[row.id] ?? ""} · ${time(row.value)}`,
      value: row.ratio,
    })),
  ];
}

/** Every figure of the chart as a table, with the measured times. */
function Figures() {
  return (
    <MonoTableViewport aria-label="Every figure">
      <table className="mono-table">
        <thead>
          <tr>
            <th scope="col">Task</th>
            <th scope="col">Scanner</th>
            <th scope="col" className="mono-num">
              Time
            </th>
            <th scope="col" className="mono-num">
              Relative
            </th>
          </tr>
        </thead>
        <tbody>
          {ORDER.flatMap((id) => {
            const { ferroni, rows } = task(id);
            return [{ id: "Ferroni", value: ferroni, ratio: 1 }, ...rows].map((row) => (
              <tr key={`${id}-${row.id}`}>
                <td>{TASKS[id].label}</td>
                <td>{row.id}</td>
                <td className="mono-num">{time(row.value)}</td>
                <td className="mono-num">{row.ratio.toFixed(2)}×</td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </MonoTableViewport>
  );
}

export type ParserComparisonProps = {
  /** The measuring conditions, shown in their own dialog. */
  conditions: ReactNode;
  /** The way to the full report. */
  report: ReactNode;
};

export function ParserComparison({ conditions, report }: ParserComparisonProps) {
  const [id, setId] = useState<TaskId>("scan");
  return (
    <div className="fl-race">
      <MonoRaceChart
        title="Four ways to read the same pages"
        description="Ferrolink’s scanner is 1×, and a shorter bar took less time. Each scanner ran inside Ferrolink and fed the same check."
        ariaLabel={`Time for ${TASKS[id].phrase}, relative to Ferrolink’s scanner`}
        rows={rowsFor(id)}
        controls={
          <MonoSegmented
            label="Task"
            value={id}
            options={ORDER.map((value) => ({ value, label: TASKS[value].label }))}
            onChange={(value) => {
              if (isTask(value)) setId(value);
            }}
          />
        }
        actions={
          <>
            <EvidenceDialog
              action="Every figure"
              title="Every figure"
              subtitle="Measured times and their ratio to Ferrolink’s scanner."
            >
              <Figures />
            </EvidenceDialog>
            <EvidenceDialog action="How it was measured" title="How this was measured">
              {conditions}
            </EvidenceDialog>
          </>
        }
        reportLink={report}
      />
    </div>
  );
}
