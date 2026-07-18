import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createProjectPackage, parseBrief } from "../tools/project-factory/project-package.mjs";

const DB_BRIEF = `# Claims Ledger

Problem: Claims records are scattered across spreadsheets.
Cel: Track claims in one auditable place.
Uzytkownicy: Claims operations lead.
Zakres MVP: Basic claim ledger with audit notes.
Ograniczenia: Internal pilot only.
Database: PostgreSQL
Stack: Node.js with Fastify

## Wymagania

- Store claim records with stable identifiers.
`;

function extractClaimSteps(deliveryModelMd) {
  const start = deliveryModelMd.indexOf("Perform the atomic claim:");
  assert.ok(start >= 0, "DELIVERY-MODEL.md should contain the claim protocol");
  const end = deliveryModelMd.indexOf("\n## ", start);
  const section = deliveryModelMd.slice(start, end === -1 ? undefined : end);
  return [...section.matchAll(/^\d+\. (.+)$/gm)].map((match) => match[1]);
}

function assertDeliveryModelConsistency(deliveryModelMd, deliveryModelJson) {
  const mdSteps = extractClaimSteps(deliveryModelMd);
  assert.deepEqual(
    mdSteps.map((step) => step.replace(/`/g, "")),
    deliveryModelJson.claim_protocol.steps,
    "MD claim steps should match delivery-model.json claim steps"
  );

  const runnableRows = deliveryModelMd.match(/^\| [^|]+ \| `[^`]+` \(working directory: `[^`]+`\) \|/gm) || [];
  assert.equal(
    runnableRows.length,
    deliveryModelJson.gates.pre_push.length,
    "MD gates table should list exactly the runnable gates from delivery-model.json"
  );
}

test("parseBrief detects an explicit Database field and captures the Stack field", () => {
  const project = parseBrief(DB_BRIEF);

  assert.equal(project.hasDatabase, true);
  assert.equal(project.database, "PostgreSQL");
  assert.equal(project.stack, "Node.js with Fastify");
});

test("parseBrief treats Database none/brak/no as an explicit no-database declaration", () => {
  const none = parseBrief("# No Db Tool\n\nProblem: Track notes.\nDatabase: NONE\n");
  assert.equal(none.hasDatabase, false);
  assert.equal(none.database, null);

  const brak = parseBrief("# Bez Bazy\n\nProblem: Notatki.\nBaza danych: brak\n");
  assert.equal(brak.hasDatabase, false);
  assert.equal(brak.database, null);
});

test("parseBrief falls back to keyword scanning when no Database field exists", () => {
  const sqlite = parseBrief("# Local Tool\n\nProblem: Track notes.\nConstraints: Store submissions in SQLite on disk.\n");
  assert.equal(sqlite.hasDatabase, true);
  assert.equal(sqlite.database, "sqlite");

  const mysql = parseBrief("# Shop Tool\n\nProblem: Orders.\nConstraints: Reuse the existing MySQL instance.\n");
  assert.equal(mysql.hasDatabase, true);
  assert.equal(mysql.database, "mysql");

  const polish = parseBrief("# Rejestr\n\nProblem: Zgloszenia.\nOgraniczenia: Potrzebna jest baza danych do zapisu.\n");
  assert.equal(polish.hasDatabase, true);
  assert.equal(polish.database, "baza danych");
});

test("parseBrief does not treat negated database mentions as adoption", () => {
  const english = parseBrief("# Simple Tool\n\nProblem: Track notes.\nConstraints: No database in the MVP. Must not use SQL.\n");
  assert.equal(english.hasDatabase, false);
  assert.equal(english.database, null);

  const without = parseBrief("# Flat Files\n\nProblem: Notes.\nConstraints: Works without a database, plain JSON files only.\n");
  assert.equal(without.hasDatabase, false);

  const polish = parseBrief("# Prosty Rejestr\n\nProblem: Notatki.\nOgraniczenia: Bez bazy danych w MVP.\n");
  assert.equal(polish.hasDatabase, false);

  const mixed = parseBrief("# Mixed Tool\n\nProblem: Orders.\nConstraints: No database at first, later PostgreSQL.\n");
  assert.equal(mixed.hasDatabase, true, "an unnegated keyword elsewhere should still count");
  assert.equal(mixed.database, "postgresql");
});

test("parseBrief treats an explicit Database: none with a qualifier as no-database", () => {
  const qualified = parseBrief("# Later Db Tool\n\nProblem: Notes.\nDatabase: none (for the MVP)\n");
  assert.equal(qualified.hasDatabase, false);
  assert.equal(qualified.database, null);
});

test("parseBrief detects inflected Polish database phrases", () => {
  const inflected = parseBrief("# Rejestr Zgloszen\n\nProblem: Zgloszenia.\nOgraniczenia: Dane trzymamy w bazie danych na serwerze.\n");
  assert.equal(inflected.hasDatabase, true);
  assert.equal(inflected.database, "baza danych");
});

test("parseBrief reports no database and no stack when the brief has no hints", () => {
  const project = parseBrief("# Plain Tool\n\nProblem: Track notes in one place.\nCel: Less chaos.\n");

  assert.equal(project.hasDatabase, false);
  assert.equal(project.database, null);
  assert.equal(project.stack, null);
});

test("parseBrief accepts Technologie as the stack field alias", () => {
  const project = parseBrief("# Narzedzie\n\nProblem: Notatki.\nTechnologie: Python with FastAPI\n");

  assert.equal(project.stack, "Python with FastAPI");
});

test("database brief keeps the lock-protected migration rules and adopts the database in JSON", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "delivery-model-db-"));
  const briefPath = path.join(outDir, "brief.md");
  await writeFile(briefPath, DB_BRIEF, "utf8");

  const result = await createProjectPackage({ briefPath, outDir });

  const deliveryModel = await readFile(path.join(result.packageDir, "DELIVERY-MODEL.md"), "utf8");
  assert.match(deliveryModel, /the brief indicates a database \(PostgreSQL\)/);
  assert.match(deliveryModel, /advisory migration lock/);
  assert.match(deliveryModel, /migration guard/);
  assert.doesNotMatch(deliveryModel, /Not applicable until a database is adopted/);
  assert.match(deliveryModel, /TBD per adopted stack \(Node\.js with Fastify\)/);

  const deliveryModelJson = JSON.parse(
    await readFile(path.join(result.packageDir, "delivery-model.json"), "utf8")
  );
  assert.deepEqual(deliveryModelJson.database, { adopted: true, hint: "PostgreSQL" });
  assert.deepEqual(deliveryModelJson.gates.pre_push, [
    { command: "node tools/scope-guard.mjs --scope <claimed-issue.md>", cwd: "." }
  ]);

  assertDeliveryModelConsistency(deliveryModel, deliveryModelJson);
});

test("no-database brief marks the migration section not applicable without implying tooling", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "delivery-model-nodb-"));
  const result = await createProjectPackage({
    briefPath: path.resolve("examples/briefs/project-brief.nodb.sample.md"),
    outDir
  });

  assert.equal(result.project.slug, "team-availability-board");
  assert.equal(result.project.hasDatabase, false);

  const deliveryModel = await readFile(path.join(result.packageDir, "DELIVERY-MODEL.md"), "utf8");
  assert.match(deliveryModel, /## Schema And Migration Changes/);
  assert.match(deliveryModel, /Not applicable until a database is adopted/);
  assert.match(deliveryModel, /replace this section with the lock-protected/);
  assert.doesNotMatch(deliveryModel, /advisory migration lock/);
  assert.doesNotMatch(deliveryModel, /migration guard/);
  assert.match(deliveryModel, /TBD per adopted stack \(Node\.js ESM\)/);

  const deliveryModelJson = JSON.parse(
    await readFile(path.join(result.packageDir, "delivery-model.json"), "utf8")
  );
  assert.deepEqual(deliveryModelJson.database, { adopted: false, hint: null });

  assertDeliveryModelConsistency(deliveryModel, deliveryModelJson);
});
