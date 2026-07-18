import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createProjectPackage } from "../tools/project-factory/project-package.mjs";
import { registerCoreIdentity } from "../tools/project-factory/register-core-identity.mjs";

const TARGET_FILES = ["DELIVERY-MODEL.md", "delivery-model.json", "VERIFICATION.md"];

async function generatePackage() {
  const outDir = await mkdtemp(path.join(tmpdir(), "register-core-identity-"));
  const result = await createProjectPackage({
    briefPath: path.resolve("examples/briefs/project-brief.sample.md"),
    outDir
  });
  return result.packageDir;
}

async function readTargetFiles(packageDir) {
  const contents = {};
  for (const fileName of TARGET_FILES) {
    contents[fileName] = await readFile(path.join(packageDir, fileName), "utf8");
  }
  return contents;
}

test("registerCoreIdentity syncs DELIVERY-MODEL.md, delivery-model.json, and VERIFICATION.md", async () => {
  const packageDir = await generatePackage();
  const result = await registerCoreIdentity({
    packageDir,
    identity: "core-1",
    login: "alice-core",
    machine: "macOS"
  });

  assert.equal(result.status, "PASS");
  assert.equal(result.package, packageDir);
  assert.equal(result.identity, "core-1");
  assert.equal(result.login, "alice-core");
  assert.deepEqual(result.files_updated, TARGET_FILES);

  const files = await readTargetFiles(packageDir);
  const model = JSON.parse(files["delivery-model.json"]);
  assert.deepEqual(
    model.core_identities.find((entry) => entry.id === "core-1"),
    { id: "core-1", vcs_login: "alice-core", machine: "macOS", status: "registered" }
  );
  assert.deepEqual(
    model.core_identities.find((entry) => entry.id === "core-2"),
    { id: "core-2", vcs_login: "TBD", machine: "TBD", status: "unregistered" }
  );

  assert.match(files["DELIVERY-MODEL.md"], /^\| core-1 \| alice-core \| macOS \| registered \|$/m);
  assert.match(files["DELIVERY-MODEL.md"], /^\| core-2 \| TBD \| TBD \| unregistered \|$/m);
  assert.match(
    files["VERIFICATION.md"],
    /^\| Core identities registered \| PASS \| Registered: alice-core\. \|$/m
  );
});

test("re-running with identical arguments is a NO_OP that changes nothing", async () => {
  const packageDir = await generatePackage();
  const args = { packageDir, identity: "core-1", login: "alice-core", machine: "macOS" };

  await registerCoreIdentity(args);
  const before = await readTargetFiles(packageDir);

  const rerun = await registerCoreIdentity(args);
  assert.equal(rerun.status, "NO_OP");
  assert.deepEqual(rerun.files_updated, []);
  assert.deepEqual(await readTargetFiles(packageDir), before);
});

test("invalid login is rejected and no file changes", async () => {
  const packageDir = await generatePackage();
  const before = await readTargetFiles(packageDir);

  const invalidLogins = ["-leading", "trailing-", "has space", "bad!login", "", "a".repeat(40)];
  for (const login of invalidLogins) {
    await assert.rejects(
      registerCoreIdentity({ packageDir, identity: "core-1", login, machine: "macOS" }),
      /Invalid login/,
      `login ${JSON.stringify(login)} should be rejected`
    );
  }

  assert.deepEqual(await readTargetFiles(packageDir), before);
});

test("unknown identity id is rejected and no file changes", async () => {
  const packageDir = await generatePackage();
  const before = await readTargetFiles(packageDir);

  await assert.rejects(
    registerCoreIdentity({ packageDir, identity: "core-9", login: "alice-core", machine: "macOS" }),
    /Unknown identity id: core-9/
  );

  assert.deepEqual(await readTargetFiles(packageDir), before);
});

test("registering the second identity keeps VERIFICATION at PASS listing both logins", async () => {
  const packageDir = await generatePackage();
  await registerCoreIdentity({ packageDir, identity: "core-1", login: "alice-core", machine: "macOS" });
  const second = await registerCoreIdentity({ packageDir, identity: "core-2", login: "bob-core", machine: "Linux" });

  assert.equal(second.status, "PASS");
  assert.deepEqual(second.files_updated, TARGET_FILES);

  const files = await readTargetFiles(packageDir);
  const model = JSON.parse(files["delivery-model.json"]);
  assert.ok(model.core_identities.every((entry) => entry.status === "registered"));

  assert.match(files["DELIVERY-MODEL.md"], /^\| core-1 \| alice-core \| macOS \| registered \|$/m);
  assert.match(files["DELIVERY-MODEL.md"], /^\| core-2 \| bob-core \| Linux \| registered \|$/m);
  assert.match(
    files["VERIFICATION.md"],
    /^\| Core identities registered \| PASS \| Registered: alice-core, bob-core\. \|$/m
  );
});
