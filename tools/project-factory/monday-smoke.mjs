#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { selectProjectIdea } from "./idea-selector.mjs";
import { createProjectPackage } from "./project-package.mjs";

const args = parseArgs(process.argv.slice(2));
const outRoot = path.resolve(args.out);
const selectionDir = path.join(outRoot, "monday-selection");

await mkdir(outRoot, { recursive: true });

console.log("[1/4] Ranking ideas");
const selection = await selectProjectIdea({
  ideasPath: args.ideas,
  outDir: selectionDir
});

console.log(`[selected] ${selection.selected.title} (${selection.selected.id}) score=${selection.selected.score}`);

console.log("[2/4] Creating project package with scaffold");
const projectPackage = await createProjectPackage({
  briefPath: path.join(selectionDir, "selected-brief.md"),
  outDir: outRoot,
  includeScaffold: true
});

console.log(`[package] ${projectPackage.packageDir}`);

console.log("[3/4] Verifying generated scaffold module");
const scaffoldModule = await import(pathToFileURL(path.join(projectPackage.packageDir, "scaffold", "src", "index.mjs")));
const scaffoldProject = scaffoldModule.describeProject();
assert.equal(scaffoldProject.name, projectPackage.project.name);
assert.equal(scaffoldProject.slug, projectPackage.project.slug);
assert.equal(scaffoldProject.implementationApproved, false);

console.log("[4/4] Generated scaffold output");
console.log(JSON.stringify(scaffoldProject, null, 2));

console.log(JSON.stringify({
  status: "PASS",
  selected: selection.selected.title,
  selectionDir,
  packageDir: projectPackage.packageDir
}, null, 2));

function parseArgs(argv) {
  const parsed = {
    ideas: "examples/briefs/monday-ideas.sample.md",
    out: "generated-projects"
  };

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

  return parsed;
}

function printHelp() {
  console.log(`Usage:
  node tools/project-factory/monday-smoke.mjs --ideas examples/briefs/monday-ideas.sample.md --out generated-projects

Runs the Monday board demo flow:
1. rank 2-6 ideas,
2. write selected brief,
3. generate project package with scaffold,
4. test and start generated scaffold.
`);
}
