#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TARGET_FILES = ["DELIVERY-MODEL.md", "delivery-model.json", "VERIFICATION.md"];
const LOGIN_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export async function registerCoreIdentity({ packageDir, identity, login, machine }) {
  const input = validateInput({ packageDir, identity, login, machine });
  const current = await readTargetFiles(input.packageDir);
  const next = buildUpdatedFiles(current, input);

  const filesUpdated = TARGET_FILES.filter((fileName) => next[fileName] !== current[fileName]);
  for (const fileName of filesUpdated) {
    await writeFile(path.join(input.packageDir, fileName), next[fileName], "utf8");
  }

  return {
    status: filesUpdated.length === 0 ? "NO_OP" : "PASS",
    package: input.packageDir,
    identity: input.identity,
    login: input.login,
    files_updated: filesUpdated
  };
}

function validateInput({ packageDir, identity, login, machine }) {
  if (!packageDir) {
    throw new Error("Missing required option: packageDir");
  }
  if (!identity) {
    throw new Error("Missing required option: identity");
  }
  if (typeof login !== "string" || !LOGIN_PATTERN.test(login)) {
    throw new Error(`Invalid login: ${JSON.stringify(login ?? "")}. Use 1-39 letters, digits, or hyphens with no leading or trailing hyphen.`);
  }
  const trimmedMachine = String(machine ?? "").trim();
  if (!trimmedMachine || trimmedMachine.includes("|")) {
    throw new Error('Invalid machine: provide a non-empty value without "|" characters.');
  }
  return { packageDir: path.resolve(packageDir), identity, login, machine: trimmedMachine };
}

async function readTargetFiles(packageDir) {
  const contents = {};
  for (const fileName of TARGET_FILES) {
    const filePath = path.join(packageDir, fileName);
    try {
      contents[fileName] = await readFile(filePath, "utf8");
    } catch {
      throw new Error(`Package file not found or unreadable: ${filePath}`);
    }
  }
  return contents;
}

function buildUpdatedFiles(current, { identity, login, machine }) {
  const model = parseDeliveryModelJson(current["delivery-model.json"]);
  const identities = Array.isArray(model.core_identities) ? model.core_identities : [];
  const entry = identities.find((candidate) => candidate.id === identity);
  if (!entry) {
    const known = identities.map((candidate) => candidate.id).join(", ");
    throw new Error(`Unknown identity id: ${identity}. Known ids: ${known || "none"}`);
  }

  entry.vcs_login = login;
  entry.machine = machine;
  entry.status = "registered";

  return {
    "DELIVERY-MODEL.md": updateIdentityRow(current["DELIVERY-MODEL.md"], entry),
    "delivery-model.json": JSON.stringify(model, null, 2) + "\n",
    "VERIFICATION.md": updateVerificationRow(current["VERIFICATION.md"], identities)
  };
}

function parseDeliveryModelJson(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Invalid JSON in delivery-model.json: ${error.message}`);
  }
}

function updateIdentityRow(deliveryModelMd, entry) {
  const rowPattern = new RegExp(`^\\| ${escapeRegExp(entry.id)} \\|[^\\n]*\\|$`, "m");
  if (!rowPattern.test(deliveryModelMd)) {
    throw new Error(`Core Identities table row for ${entry.id} not found in DELIVERY-MODEL.md`);
  }
  const row = `| ${entry.id} | ${entry.vcs_login} | ${entry.machine} | ${entry.status} |`;
  return deliveryModelMd.replace(rowPattern, () => row);
}

function updateVerificationRow(verificationMd, identities) {
  const rowPattern = /^\| Core identities registered \|[^\n]*\|$/m;
  if (!rowPattern.test(verificationMd)) {
    throw new Error('Row "Core identities registered" not found in VERIFICATION.md');
  }
  const logins = identities
    .filter((candidate) => candidate.status === "registered")
    .map((candidate) => candidate.vcs_login);
  const row = `| Core identities registered | PASS | Registered: ${logins.join(", ")}. |`;
  return verificationMd.replace(rowPattern, () => row);
}

function escapeRegExp(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseArgs(argv) {
  const parsed = {};

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--package") {
      parsed.package = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--identity") {
      parsed.identity = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--login") {
      parsed.login = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--machine") {
      parsed.machine = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!parsed.package || !parsed.identity || !parsed.login || !parsed.machine) {
    printHelp();
    throw new Error("Usage requires --package, --identity, --login, and --machine");
  }

  return parsed;
}

function printHelp() {
  console.log(`Usage:
  node tools/project-factory/register-core-identity.mjs --package generated-projects/<slug> --identity core-1 --login <vcs-login> --machine <os>

Registers a core identity in a generated project package: updates the Core Identities table in DELIVERY-MODEL.md, the matching core_identities entry in delivery-model.json, and flips the "Core identities registered" row in VERIFICATION.md to PASS once at least one identity is registered.
Validates input before writing; invalid input changes nothing. Re-running with identical arguments is a NO_OP.
`);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const result = await registerCoreIdentity({
      packageDir: args.package,
      identity: args.identity,
      login: args.login,
      machine: args.machine
    });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(JSON.stringify({
      status: "FAIL",
      error: error.message
    }, null, 2));
    process.exitCode = 1;
  }
}
