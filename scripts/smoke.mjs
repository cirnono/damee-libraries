import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { packPackages, readArchives, runPnpm } from "./pack.mjs";

const modes = process.argv.slice(2);
assert.ok(modes.length && modes.every((mode) => ["node", "next", "expo"].includes(mode)));
const directory = mkdtempSync(join(tmpdir(), "damee-libraries-smoke-"));
const archives = process.env.SMOKE_ARTIFACTS_DIR
  ? readArchives(process.env.SMOKE_ARTIFACTS_DIR)
  : packPackages(join(directory, "archives"));
const rootRequire = createRequire(import.meta.url);
const compiler = rootRequire.resolve("typescript/bin/tsc");
const env = { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1", EXPO_NO_TELEMETRY: "1" };
let finished = false;

function json(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}
function makeConsumer(name, dependencies, template, extra = {}) {
  const cwd = join(directory, name);
  mkdirSync(cwd);
  if (template) cpSync(resolve("fixtures", template), cwd, { recursive: true });
  json(join(cwd, "package.json"), {
    name: `fixture-${name}`,
    version: "0.0.0",
    private: true,
    ...extra,
    dependencies: { ...archives, ...dependencies },
    // Local archives stand in for the unpublished registry versions.
    pnpm: { overrides: { "@cirnono/damee-contracts": archives["@cirnono/damee-contracts"] } },
  });
  runPnpm(
    ["install", "--prefer-offline", "--no-frozen-lockfile", "--strict-peer-dependencies"],
    cwd,
    env,
  );
  const req = createRequire(join(cwd, "package.json"));
  for (const packageName of Object.keys(archives)) {
    const manifest = JSON.parse(
      readFileSync(join(cwd, "node_modules", packageName, "package.json"), "utf8"),
    );
    assert.ok(!JSON.stringify(manifest.dependencies ?? {}).includes("workspace:"));
    assert.ok(!existsSync(join(cwd, "node_modules", packageName, "src")));
    assert.ok(!manifest.dependencies?.react && !manifest.peerDependencies?.react);
    assert.ok(
      realpathSync(req.resolve(packageName)).startsWith(directory),
      "Package must resolve inside the temporary consumer",
    );
  }
  const coreRequire = createRequire(req.resolve("@cirnono/damee-core"));
  assert.equal(
    realpathSync(coreRequire.resolve("@cirnono/damee-contracts")),
    realpathSync(req.resolve("@cirnono/damee-contracts")),
    "Contracts must resolve to the same installed CJS instance",
  );
  return { cwd, req };
}
function typecheck(cwd, args) {
  execFileSync(process.execPath, [compiler, ...args], { cwd, stdio: "inherit", env });
}
function runNode(cwd, file) {
  execFileSync(process.execPath, [file], { cwd, stdio: "inherit", env });
}

function nodeSmoke() {
  for (const zod of ["4.6.6", "4.6.7"]) {
    const { cwd, req } = makeConsumer(`node-${zod}`, { zod, "@types/node": "22.19.15" });
    const code = `import assert from "node:assert/strict";
import { menuSnapshotSchema, adminMenuSnapshotSchema } from "@cirnono/damee-contracts";
import { countDailyCash } from "@cirnono/damee-core";
import { AUD_DENOMINATIONS } from "@cirnono/damee-core/daily-cash";
import { calendarWeekRange } from "@cirnono/damee-core/calendar";
import { parseMinorUnits } from "@cirnono/damee-core/money";
import { mapMenuTranslations } from "@cirnono/damee-core/menu";
assert.equal(menuSnapshotSchema.parse({menuId:1,locationIds:[],snapshotAt:"2026-12-22T00:00:00Z",categories:[],items:[]}).addOns.length,0);
assert.equal(adminMenuSnapshotSchema.parse({menuId:1,locationIds:[],menuSlug:"fixture",snapshotAt:"2026-12-22T00:00:00Z",categories:[],items:[]}).menuName,undefined);
assert.equal(calendarWeekRange("2026-12-22",1).from,"2026-12-21");
assert.equal(AUD_DENOMINATIONS.length,11);
assert.equal(countDailyCash([{denominationCents:100,quantity:1}]),100);
assert.equal(parseMinorUnits("12.34",{fractionDigits:2}),1234);
assert.equal(mapMenuTranslations([{locale:"zh",name:"示例"}]).displayNames.zh,"示例");
await assert.rejects(import("@cirnono/damee-core/dist/esm/calendar.js"), {code:"ERR_PACKAGE_PATH_NOT_EXPORTED"});`;
    writeFileSync(join(cwd, "check.mjs"), code);
    writeFileSync(
      join(cwd, "check.cjs"),
      code
        .replaceAll(/import (\{[^}]+\}|assert) from "([^"]+)";/g, "const $1 = require('$2');")
        .replace(
          'await assert.rejects(import("@cirnono/damee-core/dist/esm/calendar.js"), {code:"ERR_PACKAGE_PATH_NOT_EXPORTED"});',
          'assert.throws(()=>require("@cirnono/damee-core/dist/esm/calendar.js"), {code:"ERR_PACKAGE_PATH_NOT_EXPORTED"});',
        ),
    );
    runNode(cwd, "check.mjs");
    runNode(cwd, "check.cjs");
    const typeCode = `import { menuSnapshotSchema, type MenuSnapshot } from "@cirnono/damee-contracts";
import { parseMinorUnits } from "@cirnono/damee-core/money";
const result: MenuSnapshot = menuSnapshotSchema.parse({});
const cents: number = parseMinorUnits("1.25", {fractionDigits:2});
// @ts-expect-error amount text is required
parseMinorUnits(1.25, {fractionDigits:2});
void result; void cents;`;
    writeFileSync(join(cwd, "types.mts"), typeCode);
    writeFileSync(join(cwd, "types.cts"), typeCode);
    typecheck(cwd, [
      "--strict",
      "--noEmit",
      "--target",
      "ES2020",
      "--module",
      "NodeNext",
      "--lib",
      "ES2020",
      "--types",
      "node",
      "types.mts",
      "types.cts",
    ]);
    typecheck(cwd, [
      "--strict",
      "--noEmit",
      "--target",
      "ES2020",
      "--module",
      "ESNext",
      "--moduleResolution",
      "bundler",
      "types.mts",
    ]);
    const contractRequire = createRequire(req.resolve("@cirnono/damee-contracts"));
    assert.equal(realpathSync(contractRequire.resolve("zod")), realpathSync(req.resolve("zod")));
    runPnpm(["audit", "--prod", "--audit-level", "high"], cwd, env);
    console.log(
      `Node ESM/CJS, conditional exports, Zod ${zod} peer and installed TS types passed.`,
    );
  }
}

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  server.close();
  return port;
}

function sameReact(req, framework) {
  const fromFramework = createRequire(req.resolve(`${framework}/package.json`));
  assert.equal(realpathSync(fromFramework.resolve("react")), realpathSync(req.resolve("react")));
}

async function nextSmoke() {
  for (const { next, react, bundler } of [
    { next: "15.5.18", react: "19.2.6", bundler: "webpack" },
    { next: "16.4.5", react: "19.2.3", bundler: "webpack" },
    { next: "16.4.5", react: "19.2.3", bundler: "turbopack" },
  ]) {
    const { cwd, req } = makeConsumer(
      `next-${next}-${bundler}`,
      {
        next,
        react,
        "react-dom": react,
        zod: "4.6.7",
        typescript: "5.9.3",
        "@types/react": "19.2.14",
        "@types/react-dom": "19.2.3",
        "@types/node": "22.19.15",
      },
      "next",
    );
    sameReact(req, "next");
    sameReact(req, "react-dom");
    runPnpm(
      [
        "exec",
        "next",
        "build",
        ...(next.startsWith("16") && bundler === "webpack" ? ["--webpack"] : []),
      ],
      cwd,
      env,
    );
    const port = await freePort();
    const server = spawn(
      process.execPath,
      [
        req.resolve("next/dist/bin/next"),
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      { cwd, env, stdio: "inherit" },
    );
    try {
      const url = `http://127.0.0.1:${port}`;
      let html;
      for (let retry = 0; retry < 40; retry++) {
        if (server.exitCode !== null) throw new Error("Next server exited");
        try {
          const response = await fetch(url);
          if (response.ok) {
            html = await response.text();
            break;
          }
        } catch {
          /* Server may still be starting. */
        }
        await delay(500);
      }
      assert.ok(
        html?.includes("server:<!-- -->2026-12-21<!-- -->:<!-- -->0") ||
          html?.replaceAll("<!-- -->", "").includes("server:2026-12-21:0"),
      );
      assert.ok(html.includes("waiting"));
      if (process.env.PLAYWRIGHT_MODULE) {
        const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
        const browser = await chromium.launch({
          executablePath: process.env.CHROMIUM_EXECUTABLE,
          args: ["--no-sandbox"],
        });
        try {
          const page = await browser.newPage();
          await page.goto(url);
          await page.getByRole("button", { name: "Calculate" }).click();
          await page.getByText("125", { exact: true }).waitFor();
          console.log(`Next ${next} ${bundler} hydrated browser client passed.`);
        } finally {
          await browser.close();
        }
      } else
        console.log(`Next ${next} ${bundler} browser execution skipped (PLAYWRIGHT_MODULE unset).`);
      console.log(`Next ${next} ${bundler} server runtime and client production bundle passed.`);
    } finally {
      if (server.exitCode === null) {
        server.kill();
        await once(server, "exit");
      }
    }
  }
}

function expoSmoke() {
  const { cwd, req } = makeConsumer(
    "expo",
    {
      expo: "54.0.34",
      "react-native": "0.81.5",
      react: "19.1.0",
      zod: "4.6.7",
      "@babel/core": "7.29.0",
      "@types/react": "19.1.17",
      typescript: "5.9.3",
    },
    "expo",
    { main: "index.ts" },
  );
  sameReact(req, "react-native");
  typecheck(cwd, ["--noEmit"]);
  for (const platform of ["android", "ios"]) {
    runPnpm(
      [
        "exec",
        "expo",
        "export",
        "--platform",
        platform,
        "--output-dir",
        `bundle-${platform}`,
        "--max-workers",
        "2",
      ],
      cwd,
      env,
    );
    const output = join(cwd, `bundle-${platform}`);
    const metadata = JSON.parse(readFileSync(join(output, "metadata.json"), "utf8"));
    assert.ok(metadata.fileMetadata[platform]?.bundle, `Metro did not emit a ${platform} bundle`);
    assert.ok(existsSync(join(output, metadata.fileMetadata[platform].bundle)));
    console.log(`Expo SDK 54 Metro ${platform} bundle passed; device execution was not performed.`);
  }
}

try {
  if (modes.includes("node")) nodeSmoke();
  if (modes.includes("next")) await nextSmoke();
  if (modes.includes("expo")) expoSmoke();
  finished = true;
} finally {
  if (finished) rmSync(directory, { recursive: true, force: true });
  else console.error(`Consumer fixture kept for diagnosis: ${directory}`);
}
