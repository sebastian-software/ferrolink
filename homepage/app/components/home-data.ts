import { family } from "ferramenta-family/registry";

import homeSamples from "../data/home-samples.json";

/* Everything the homepage shows is generated, never edited by hand: the check
   specimens and the parser comparison in app/data/home-samples.json
   (scripts/render-home-samples.mjs), the release facts in app/data/site.json
   (scripts/write-site-data.mjs, at build time). */
export const samples = homeSamples;

const member = family.find((entry) => entry.name === "ferrolink");
if (!member) throw new Error("Ferrolink is missing from the family registry.");
export const ferrolink = member;

const application = family.find((entry) => entry.name === "ardo");
if (!application?.runsOn?.includes("ferrolink")) {
  throw new Error("The registry no longer says that Ardo runs on Ferrolink.");
}
export const ardo = application;

/** The failed example reports one issue of every kind the check knows. */
export const issueKinds = [
  ...new Set(samples.example.states[0]?.issues.map((issue) => issue.kind) ?? []),
];
if (issueKinds.length === 0) throw new Error("The failed example reports no issues.");

const wholeCheckTask = samples.speed.tasks.find((task) => task.id === "check");
if (!wholeCheckTask) throw new Error("The parser comparison lacks the whole check.");
/** The measured whole check on all cores, from docs/parsers.md. */
export const wholeCheck = {
  time: `${wholeCheckTask.ferroni.toLocaleString("en-US", { maximumFractionDigits: 1 })} ms`,
  pages: samples.speed.measured.pages,
  threads: samples.speed.measured.threads,
  version: samples.speed.measured.ferrolink,
};

/** The issue kinds as the command line and formatIssues() print them. */
export const kindLabel = (kind: string) => kind.replaceAll("_", " ");

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
/** Small counts in words, as the reading text writes them. */
export const spelled = (count: number) => NUMBERS[count] ?? count.toLocaleString("en-US");

/** The first letter in upper case, for a label that starts with a count. */
export const capitalized = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** The first letter in lower case, to set a registry phrase inside a sentence. */
export const lowerFirst = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

/** A count and its noun, in words. */
export const counted = (count: number, one: string, many: string) =>
  `${spelled(count)} ${count === 1 ? one : many}`;

export type Issue = (typeof samples.example.states)[number]["issues"][number];

export const issueLabel = (issues: number) =>
  issues === 0 ? "No issues found" : capitalized(`${counted(issues, "issue", "issues")} found`);

/** The lines a file's issues point at, to mark them in its source. */
export const markedLines = (issues: readonly Issue[], source?: string) =>
  issues
    .filter((issue) => source === undefined || issue.source === source)
    .map((issue) => issue.line);
