import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import test from "node:test";

test("published declarations infer scoped names and support global pack augmentation", () => {
  const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
  const result = spawnSync(process.execPath, [
    tsc, "--strict", "--noEmit", "--module", "NodeNext", "--target", "ES2020", "test/fixtures/consumer.ts",
  ], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
