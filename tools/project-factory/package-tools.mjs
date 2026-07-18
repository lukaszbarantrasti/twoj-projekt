// Executable tool templates emitted into generated project packages.
// Kept separate from delivery-model.mjs so that module stays focused on
// the coordination documents while this one owns runnable skeletons.

// Renders the file-scope guard emitted into every package (with or
// without a scaffold) at tools/scope-guard.mjs. The guard is plain Node
// ESM with no dependencies so it runs in a freshly generated package
// before any stack is selected.
export function renderScopeGuard() {
  return `#!/usr/bin/env node
// File-scope guard - checks changed paths against the claimed issue's
// "## File scope" section.
//
// Usage:
//   node tools/scope-guard.mjs --scope <claimed-issue.md> [--base <ref>]
//
// The scope file is a Markdown document (typically the claimed issue
// body) whose "## File scope" section contains a bullet list of allowed
// paths or globs. The guard collects:
//   - committed changes:               git diff --name-only <base>...HEAD
//   - staged and working-tree changes: git status --porcelain
// and matches every changed path against the allowed globs. It prints a
// JSON PASS report and exits 0 when everything is in scope, or prints a
// JSON FAIL report listing the violating paths and exits 1 otherwise.
// A scope file without a "## File scope" section is an error (exit 1).
//
// Default base ref: origin/main; any ref git understands works.

import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";

const DEFAULT_BASE = "origin/main";

try {
  const args = parseArgs(process.argv.slice(2));
  const scopeText = await readFile(args.scope, "utf8");
  const allowed = extractFileScope(scopeText);
  const changed = await collectChangedPaths(args.base);
  const violations = changed.filter(
    (filePath) => !allowed.some((glob) => matchGlob(glob, filePath))
  );

  const report = {
    status: violations.length === 0 ? "PASS" : "FAIL",
    base: args.base,
    scope_file: args.scope,
    allowed_globs: allowed,
    checked_paths: changed,
    violations
  };

  if (report.status === "PASS") {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.error(JSON.stringify(report, null, 2));
    process.exitCode = 1;
  }
} catch (error) {
  console.error(JSON.stringify({ status: "FAIL", error: error.message }, null, 2));
  process.exitCode = 1;
}

function parseArgs(argv) {
  const parsed = { base: DEFAULT_BASE };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--scope" || arg === "--base") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error("Missing value for " + arg);
      }
      parsed[arg === "--scope" ? "scope" : "base"] = value;
      index += 1;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
    throw new Error("Unknown argument: " + arg);
  }

  if (!parsed.scope) {
    printHelp();
    throw new Error("Usage requires --scope <claimed-issue.md>");
  }

  return parsed;
}

function printHelp() {
  console.log([
    "Usage:",
    "  node tools/scope-guard.mjs --scope <claimed-issue.md> [--base <ref>]",
    "",
    "Checks committed (<base>...HEAD), staged, and working-tree changes",
    "against the bullet-list globs in the scope file's ## File scope",
    "section. Default base ref: " + DEFAULT_BASE + "."
  ].join("\\n"));
}

// Extracts allowed globs from the "## File scope" section: every bullet
// line ("- entry" or "* entry") until the next "##" heading counts, and
// surrounding inline-code backticks are stripped from each entry.
function extractFileScope(text) {
  const lines = String(text).replace(/\\r\\n/g, "\\n").split("\\n");
  const startIndex = lines.findIndex((line) => isFileScopeHeading(line));

  if (startIndex === -1) {
    throw new Error('Scope file has no "## File scope" section');
  }

  const globs = [];
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line.startsWith("## ")) {
      break;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      const entry = stripInlineCode(line.slice(2).trim());
      if (entry) {
        globs.push(entry);
      }
    }
  }

  if (globs.length === 0) {
    throw new Error('The "## File scope" section contains no bullet entries');
  }

  return globs;
}

function isFileScopeHeading(line) {
  return line.trim().toLowerCase().replace(/\\s+/g, " ") === "## file scope";
}

function stripInlineCode(entry) {
  let value = entry;
  while (value.length > 1 && value.startsWith("\`") && value.endsWith("\`")) {
    value = value.slice(1, -1);
  }
  return value.trim();
}

async function collectChangedPaths(base) {
  const diffOutput = await runGit(["diff", "--name-only", base + "...HEAD"]);
  const statusOutput = await runGit(["status", "--porcelain"]);
  const paths = new Set();

  for (const line of diffOutput.split("\\n")) {
    const filePath = unquotePath(line.trim());
    if (filePath) {
      paths.add(filePath);
    }
  }

  // Porcelain v1 lines look like "XY <path>" or "XY <old> -> <new>" for
  // renames; the post-rename path is the one that must stay in scope.
  for (const line of statusOutput.split("\\n")) {
    if (line.trim() === "") {
      continue;
    }
    const entry = line.slice(3);
    const arrowIndex = entry.indexOf(" -> ");
    const filePath = unquotePath(
      (arrowIndex === -1 ? entry : entry.slice(arrowIndex + 4)).trim()
    );
    if (filePath) {
      paths.add(filePath);
    }
  }

  return [...paths].sort();
}

// Git prints unusual paths (spaces, non-ASCII) C-quoted. Only the
// surrounding quotes are stripped here; escape sequences inside such
// paths are not decoded (known limit of this skeleton).
function unquotePath(filePath) {
  if (filePath.length > 1 && filePath.startsWith('"') && filePath.endsWith('"')) {
    return filePath.slice(1, -1);
  }
  return filePath;
}

function runGit(args) {
  return new Promise((resolve, reject) => {
    execFile("git", args, { maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        const detail = String(stderr || error.message).trim();
        reject(new Error("git " + args.join(" ") + " failed: " + detail));
        return;
      }
      resolve(String(stdout));
    });
  });
}

// Minimal self-contained glob matcher. Supported syntax:
//   *   any run of characters within one path segment (never "/")
//   ?   exactly one character within a segment (never "/")
//   **  any run of characters across segments (including none)
// A pattern ending with "/" is treated as a directory prefix, as if
// "**" were appended. Known limits: no brace expansion {a,b}, no
// character classes [abc], no negation, no escape sequences; matching
// is literal, case-sensitive, and expects "/" separators exactly as git
// prints them. Exact paths without wildcards match only themselves.
function matchGlob(glob, filePath) {
  return globToRegExp(glob).test(filePath);
}

function globToRegExp(glob) {
  const normalized = glob.endsWith("/") ? glob + "**" : glob;
  let pattern = "";

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index];
    if (char === "*") {
      if (normalized[index + 1] === "*") {
        index += 1;
        if (normalized[index + 1] === "/") {
          index += 1;
          pattern += "(?:[^/]+/)*";
        } else {
          pattern += ".*";
        }
      } else {
        pattern += "[^/]*";
      }
    } else if (char === "?") {
      pattern += "[^/]";
    } else {
      pattern += escapeRegExpChar(char);
    }
  }

  return new RegExp("^" + pattern + "$");
}

function escapeRegExpChar(char) {
  return "\\\\^$.*+?()[]{}|/".includes(char) ? "\\\\" + char : char;
}
`;
}
