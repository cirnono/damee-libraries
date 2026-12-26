import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { packPackages, verifyArchive } from "../scripts/pack.mjs";

test("archive validation accepts only the built files and matching publication metadata", () => {
  const fixture = mkdtempSync(join(tmpdir(), "damee-archive-review-"));
  const source = resolve("packages/contracts");
  const staged = join(fixture, "package");
  const archive = join(fixture, "candidate.tgz");
  mkdirSync(staged);
  try {
    for (const file of ["dist", "package.json", "README.md", "CHANGELOG.md"]) {
      cpSync(join(source, file), join(staged, file), { recursive: true });
    }
    const pack = () => {
      execFileSync("tar", [
        "-czf",
        archive,
        "-C",
        fixture,
        ...[
          "package/package.json",
          "package/README.md",
          "package/CHANGELOG.md",
          ...["esm", "cjs"].flatMap((format) => [
            `package/dist/${format}/index.js`,
            `package/dist/${format}/index.d.ts`,
          ]),
          "package/dist/cjs/package.json",
        ],
      ]);
    };
    pack();
    assert.equal(
      verifyArchive(source, archive).version,
      JSON.parse(readFileSync(join(source, "package.json"), "utf8")).version,
    );
    const manifestPath = join(staged, "package.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    writeFileSync(manifestPath, JSON.stringify({ ...manifest, version: "9.9.9" }));
    pack();
    assert.throws(() => verifyArchive(source, archive), /Packed version differs/);
    writeFileSync(manifestPath, JSON.stringify(manifest));
    pack();
    writeFileSync(
      join(staged, "dist", "unexpected-fixture.txt"),
      "synthetic marker, not a credential",
    );
    execFileSync("tar", [
      "-czf",
      archive,
      "-C",
      fixture,
      "package/package.json",
      "package/README.md",
      "package/CHANGELOG.md",
      "package/dist/esm/index.js",
      "package/dist/esm/index.d.ts",
      "package/dist/cjs/index.js",
      "package/dist/cjs/index.d.ts",
      "package/dist/cjs/package.json",
      "package/dist/unexpected-fixture.txt",
    ]);
    assert.throws(() => verifyArchive(source, archive), /Unexpected or missing archive files/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test("packing uses pnpm even when launched by npm exec", () => {
  const fixture = mkdtempSync(join(tmpdir(), "damee-pack-launcher-"));
  const previous = process.env.npm_execpath;
  try {
    const fakeNpm = join(fixture, "npm-cli.js");
    writeFileSync(fakeNpm, 'throw new Error("Wrong package manager");');
    process.env.npm_execpath = fakeNpm;
    const archives = packPackages(fixture);
    assert.equal(Object.keys(archives).length, 2);
  } finally {
    if (previous === undefined) delete process.env.npm_execpath;
    else process.env.npm_execpath = previous;
    rmSync(fixture, { recursive: true, force: true });
  }
});
