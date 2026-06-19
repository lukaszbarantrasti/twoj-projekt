#!/usr/bin/env node
import { selectProjectIdea } from "./idea-selector.mjs";

try {
  const args = parseArgs(process.argv.slice(2));
  const result = await selectProjectIdea({
    ideasPath: args.ideas,
    outDir: args.out
  });

  console.log(JSON.stringify({
    status: "PASS",
    selected: {
      id: result.selected.id,
      title: result.selected.title,
      score: result.selected.score,
      recommendation: result.selected.recommendation
    },
    files: result.files
  }, null, 2));
} catch (error) {
  console.error(JSON.stringify({
    status: "FAIL",
    error: error.message
  }, null, 2));
  process.exitCode = 1;
}

function parseArgs(argv) {
  const parsed = {};

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--ideas") {
      parsed.ideas = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--out") {
      parsed.out = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!parsed.ideas || !parsed.out) {
    printHelp();
    throw new Error("Usage requires --ideas and --out");
  }

  return parsed;
}

function printHelp() {
  console.log(`Usage:
  node tools/project-factory/select-project-idea.mjs --ideas examples/briefs/monday-ideas.sample.md --out generated-projects/monday-selection

Ranks 2-6 project ideas and writes idea-selection.md, idea-selection.json, and selected-brief.md.
`);
}
