import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

export function runPnpm(args, cwd = process.cwd(), env = process.env) {
  const executable = process.env.npm_execpath;
  // npm_execpath can point to npm when the script is launched through npm exec/npx.
  if (executable && /^pnpm\.(?:cjs|js)$/.test(basename(executable))) {
    execFileSync(process.execPath, [executable, ...args], { cwd, env, stdio: "inherit" });
  } else {
    execFileSync("pnpm", args, { cwd, env, stdio: "inherit" });
  }
}

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

export function verifyArchive(cwd, archive) {
  const original = JSON.parse(readFileSync(resolve(cwd, "package.json"), "utf8"));
  const sourceRoot = resolve(cwd, "src");
  const expected = [
    "package/package.json",
    "package/README.md",
    "package/CHANGELOG.md",
    "package/dist/cjs/package.json",
  ];
  for (const path of files(sourceRoot)) {
    if (!path.endsWith(".ts") || path.endsWith(".d.ts")) continue;
    const stem = relative(sourceRoot, path).replaceAll("\\", "/").slice(0, -3);
    for (const format of ["esm", "cjs"]) {
      expected.push(`package/dist/${format}/${stem}.js`, `package/dist/${format}/${stem}.d.ts`);
    }
  }
  const entries = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" })
    .trim()
    .split(/\r?\n/);
  assert.deepEqual(
    entries.sort(),
    expected.sort(),
    `Unexpected or missing archive files in ${original.name}`,
  );
  const packed = JSON.parse(
    execFileSync("tar", ["-xOzf", archive, "package/package.json"], { encoding: "utf8" }),
  );
  for (const key of [
    "name",
    "version",
    "type",
    "exports",
    "main",
    "module",
    "types",
    "peerDependencies",
    "publishConfig",
    "sideEffects",
  ]) {
    assert.deepEqual(packed[key], original[key], `Packed ${key} differs from source manifest`);
  }
  const expectedDependencies = Object.fromEntries(
    Object.entries(original.dependencies ?? {}).map(([name, spec]) => {
      if (name === "@cirnono/damee-contracts" && spec === "workspace:^") {
        const contracts = JSON.parse(
          readFileSync(resolve(cwd, "../contracts/package.json"), "utf8"),
        );
        return [name, `^${contracts.version}`];
      }
      return [name, spec];
    }),
  );
  assert.deepEqual(packed.dependencies ?? {}, expectedDependencies);
  assert.equal(
    JSON.parse(
      execFileSync("tar", ["-xOzf", archive, "package/dist/cjs/package.json"], {
        encoding: "utf8",
      }),
    ).type,
    "commonjs",
  );
  return packed;
}

export function readArchives(destination) {
  const output = resolve(destination);
  const packages = {};
  for (const directory of ["contracts", "core"]) {
    const cwd = resolve("packages", directory);
    const manifest = JSON.parse(readFileSync(resolve(cwd, "package.json"), "utf8"));
    const archive = resolve(
      output,
      `${manifest.name.replace(/^@/, "").replace("/", "-")}-${manifest.version}.tgz`,
    );
    assert.ok(existsSync(archive), `Archive missing: ${archive}`);
    verifyArchive(cwd, archive);
    packages[manifest.name] = `file:${archive.replaceAll("\\", "/")}`;
  }
  return packages;
}

export function packPackages(destination) {
  const output = resolve(destination);
  mkdirSync(output, { recursive: true });
  for (const directory of ["contracts", "core"]) {
    runPnpm(["pack", "--pack-destination", output], resolve("packages", directory));
  }
  return readArchives(output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  packPackages(process.argv[2] ?? "artifacts");
}
