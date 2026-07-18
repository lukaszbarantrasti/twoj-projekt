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
//   - committed changes:               git diff --name-only --no-renames <base>...HEAD
//   - staged and working-tree changes: git status --porcelain --untracked-files=all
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
  console.error(JSON.stringify({ status: "ERROR", error: error.message }, null, 2));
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
  // --no-renames keeps a moved file visible as delete + add, so a file
  // moved out of (or into) scope is checked on both sides of the rename.
  const diffOutput = await runGit(["diff", "--name-only", "--no-renames", base + "...HEAD"]);
  // --untracked-files=all lists files inside new directories instead of
  // collapsing them to "dir/", which narrow globs could never match.
  const statusOutput = await runGit(["status", "--porcelain", "--untracked-files=all"]);
  const paths = new Set();

  for (const line of diffOutput.split("\\n")) {
    const filePath = unquotePath(line.trim());
    if (filePath) {
      paths.add(filePath);
    }
  }

  // Porcelain v1 lines look like "XY <path>" or "XY <old> -> <new>" for
  // renames; both sides of a rename must stay in scope.
  for (const line of statusOutput.split("\\n")) {
    if (line.trim() === "") {
      continue;
    }
    const entry = line.slice(3);
    const arrowIndex = entry.indexOf(" -> ");
    if (arrowIndex === -1) {
      const filePath = unquotePath(entry.trim());
      if (filePath) {
        paths.add(filePath);
      }
      continue;
    }
    const oldPath = unquotePath(entry.slice(0, arrowIndex).trim());
    const newPath = unquotePath(entry.slice(arrowIndex + 4).trim());
    if (oldPath) {
      paths.add(oldPath);
    }
    if (newPath) {
      paths.add(newPath);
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

// Renders the claim-protocol checker emitted into every package at
// tools/claim-check.mjs. Like the scope guard it is plain Node ESM with
// no dependencies; it is strictly offline and never calls gh or the
// network itself - it only evaluates issue JSON the agent already saved.
export function renderClaimCheck() {
  return `#!/usr/bin/env node
// Claim-protocol checker - resolves a contested atomic claim from the
// issue JSON produced by gh, entirely offline.
//
// Usage:
//   gh issue view <n> --json comments,assignees > issue.json
//   node tools/claim-check.mjs --issue issue.json --model delivery-model.json --login <CORE_LOGIN>
//   gh issue view <n> --json comments,assignees | node tools/claim-check.mjs --login <CORE_LOGIN>
//
// This script NEVER calls gh or the network: it only reads the issue
// JSON (from --issue or stdin) and the package's delivery-model.json
// (--model, default "delivery-model.json" in the working directory).
//
// Rules (mirror of claim_protocol in delivery-model.json):
//   - Comments are ordered by createdAt (ISO-8601, compared
//     lexicographically) with the array order gh returned as tie-break;
//     if any comment lacks createdAt, the array order is used for all
//     of them so the ordering stays total and deterministic.
//   - A CLAIM is a comment whose body starts with
//     "CLAIM <login> <timestamp>" (surrounding whitespace tolerated).
//     Validity is decided by the comment's author.login, compared
//     case-insensitively to the vcs_login values of core_identities
//     entries with status "registered" - the body's <login> token is
//     informational only, so nobody can claim as someone else.
//   - A CLAIM is retracted when its author posts a later comment whose
//     body starts with "CLAIM-RETRACT". Retraction authorship is also
//     the comment author, so nobody can retract someone else's claim.
//   - The valid CLAIM (registered author, not retracted) with the
//     lowest order wins. CLAIMs from unregistered identities never
//     block or win a claim.
//
// Output: one JSON object { status, login, winner, valid_claims,
// ignored_claims }. Status WIN exits 0; LOSE (with the required
// back-off action), NO_VALID_CLAIM, and errors exit 1.

import { readFile } from "node:fs/promises";

const DEFAULT_MODEL = "delivery-model.json";

try {
  const args = parseArgs(process.argv.slice(2));
  const registered = await readRegisteredLogins(args.model);
  const issue = parseIssue(await readIssueInput(args.issue));
  const report = evaluateClaims(issue.comments, registered, args.login);

  if (report.status === "WIN") {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.error(JSON.stringify(report, null, 2));
    process.exitCode = 1;
  }
} catch (error) {
  console.error(JSON.stringify({ status: "ERROR", error: error.message }, null, 2));
  process.exitCode = 1;
}

function parseArgs(argv) {
  const parsed = { model: DEFAULT_MODEL };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--issue" || arg === "--model" || arg === "--login") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error("Missing value for " + arg);
      }
      parsed[arg.slice(2)] = value;
      index += 1;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
    throw new Error("Unknown argument: " + arg);
  }

  if (!parsed.login) {
    printHelp();
    throw new Error("Usage requires --login <CORE_LOGIN>");
  }

  return parsed;
}

function printHelp() {
  console.log([
    "Usage:",
    "  node tools/claim-check.mjs --issue <issue.json> --model <delivery-model.json> --login <CORE_LOGIN>",
    "",
    "<issue.json> is the saved output of:",
    "  gh issue view <n> --json comments,assignees",
    "When --issue is omitted, the issue JSON is read from stdin.",
    "Default --model: " + DEFAULT_MODEL + " in the working directory.",
    "The checker is offline; it never calls gh or the network itself."
  ].join("\\n"));
}

async function readRegisteredLogins(modelPath) {
  let text;
  try {
    text = await readFile(modelPath, "utf8");
  } catch {
    throw new Error("Cannot read delivery model: " + modelPath);
  }

  let model;
  try {
    model = JSON.parse(stripBom(text));
  } catch (error) {
    throw new Error("Invalid JSON in " + modelPath + ": " + error.message);
  }

  const identities = Array.isArray(model.core_identities) ? model.core_identities : [];
  const logins = identities
    .filter((identity) => identity && identity.status === "registered")
    .map((identity) => String(identity.vcs_login));

  if (logins.length === 0) {
    throw new Error(
      "No registered core identities in " + modelPath + ". " +
      "Run the identity registration first (register-core-identity, see the " +
      "Core Identities table in DELIVERY-MODEL.md) before evaluating claims."
    );
  }

  return logins;
}

async function readIssueInput(issuePath) {
  if (issuePath) {
    return readFile(issuePath, "utf8");
  }
  if (process.stdin.isTTY) {
    throw new Error(
      "No --issue file given and stdin is a terminal; pass --issue <issue.json> " +
      "or pipe the output of: gh issue view <n> --json comments,assignees"
    );
  }

  let data = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    data += chunk;
  }
  if (data.trim() === "") {
    throw new Error("Empty issue JSON on stdin");
  }
  return data;
}

function parseIssue(text) {
  let issue;
  try {
    issue = JSON.parse(stripBom(text));
  } catch (error) {
    throw new Error("Invalid issue JSON: " + error.message);
  }
  if (issue === null || typeof issue !== "object") {
    throw new Error("Issue JSON must be an object with a comments array");
  }
  return { comments: Array.isArray(issue.comments) ? issue.comments : [] };
}

function evaluateClaims(comments, registeredLogins, login) {
  const ordered = orderComments(comments);
  const { valid, ignored } = classifyClaims(ordered, registeredLogins);
  const report = {
    status: "NO_VALID_CLAIM",
    login,
    winner: null,
    valid_claims: valid,
    ignored_claims: ignored
  };

  if (valid.length === 0) {
    return report;
  }

  // "ordered" is already sorted, so the first valid CLAIM has the
  // lowest order and wins.
  report.winner = valid[0].login;
  if (lower(report.winner) === lower(login)) {
    report.status = "WIN";
  } else {
    report.status = "LOSE";
    report.action = "remove your assignment and post CLAIM-RETRACT " + login;
  }
  return report;
}

// Deterministic, transitive comment order: when every comment carries a
// createdAt string (gh always returns one), sort by createdAt (ISO-8601
// strings compare lexicographically) with the array position gh returned
// as the tie-break; otherwise keep the array order for all comments. A
// single sort key keeps the order total — per-pair fallbacks would not.
function orderComments(comments) {
  const entries = comments.map((comment, index) => ({ comment: comment || {}, index }));
  const allDated = entries.every((entry) => typeof entry.comment.createdAt === "string");
  if (allDated) {
    entries.sort((a, b) => {
      if (a.comment.createdAt !== b.comment.createdAt) {
        return a.comment.createdAt < b.comment.createdAt ? -1 : 1;
      }
      return a.index - b.index;
    });
  }
  return entries.map((entry, order) => ({ order, comment: entry.comment }));
}

function classifyClaims(ordered, registeredLogins) {
  const registeredSet = new Set(registeredLogins.map(lower));
  const retractions = ordered
    .filter((entry) => firstToken(entry.comment) === "CLAIM-RETRACT")
    .map((entry) => ({ author: lower(authorLogin(entry.comment)), order: entry.order }));

  const valid = [];
  const ignored = [];
  for (const entry of ordered) {
    if (firstToken(entry.comment) !== "CLAIM") {
      continue;
    }
    const claim = describeClaim(entry);
    if (!registeredSet.has(lower(claim.login))) {
      ignored.push({ ...claim, reason: "unregistered author" });
    } else if (isRetracted(claim, retractions)) {
      ignored.push({ ...claim, reason: "retracted" });
    } else {
      valid.push(claim);
    }
  }
  return { valid, ignored };
}

function describeClaim(entry) {
  return {
    order: entry.order,
    id: entry.comment.id === undefined ? null : entry.comment.id,
    created_at: typeof entry.comment.createdAt === "string" ? entry.comment.createdAt : null,
    login: authorLogin(entry.comment)
  };
}

// A CLAIM is retracted only by a strictly later CLAIM-RETRACT comment
// from the same author (case-insensitive).
function isRetracted(claim, retractions) {
  const author = lower(claim.login);
  return retractions.some((retraction) => retraction.author === author && retraction.order > claim.order);
}

function firstToken(comment) {
  return String(comment.body === undefined || comment.body === null ? "" : comment.body)
    .trim()
    .split(/\\s+/)[0];
}

function authorLogin(comment) {
  if (comment.author && typeof comment.author.login === "string") {
    return comment.author.login;
  }
  return "";
}

function lower(value) {
  return String(value === undefined || value === null ? "" : value).toLowerCase();
}

// Files saved through Windows shells often carry a UTF-8 BOM; gh output
// piped through PowerShell redirection is the common case here.
function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}
`;
}
