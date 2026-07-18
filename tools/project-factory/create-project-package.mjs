#!/usr/bin/env node
import { createProjectPackage } from "./project-package.mjs";

try {
  const args = parseArgs(process.argv.slice(2));
  const result = await createProjectPackage({
    briefPath: args.brief,
    outDir: args.out,
    includeScaffold: args.withScaffold
  });

  console.log(JSON.stringify({
    status: "PASS",
    packageDir: result.packageDir,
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
    if (arg === "--brief") {
      parsed.brief = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--out") {
      parsed.out = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--with-scaffold") {
      parsed.withScaffold = true;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!parsed.brief || !parsed.out) {
    printHelp();
    throw new Error("Usage requires --brief and --out");
  }

  return parsed;
}

function printHelp() {
  console.log(`Usage:
  node tools/project-factory/create-project-package.mjs --brief examples/briefs/project-brief.sample.md --out generated-projects --with-scaffold

Creates a project package folder containing PROJECT.md, REQUIREMENTS.md, ROADMAP.md, PRD.md, BACKLOG.md, RISKS.md, APPROVAL-GATES.md, AI-REVIEW-PROMPT.md, VERIFICATION.md, AGENTS.md, DELIVERY-MODEL.md, CORE-AGENT-START-PROMPT.md, HANDOFF_CURRENT.md, approval-gates.json, delivery-model.json, and project.json.
Use --with-scaffold to also create a minimal starter software scaffold.
`);
}
