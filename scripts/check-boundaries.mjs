import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve, relative, isAbsolute } from "node:path";
import ts from "typescript";

const permitted = {
  contracts: { runtime: [], peers: ["zod"] },
  core: { runtime: ["@cirnono/damee-contracts"], peers: [] },
};
const actualPackages = readdirSync("packages", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
assert.deepEqual(actualPackages, Object.keys(permitted).sort());

function visitFiles(directory, check) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) visitFiles(path, check);
    else if (entry.name.endsWith(".ts")) check(path);
  }
}

for (const [name, allowed] of Object.entries(permitted)) {
  const pkg = JSON.parse(readFileSync(`packages/${name}/package.json`, "utf8"));
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), [...allowed.runtime].sort());
  assert.deepEqual(Object.keys(pkg.peerDependencies ?? {}).sort(), [...allowed.peers].sort());
  assert.equal(Object.keys(pkg.optionalDependencies ?? {}).length, 0);
  const sourceRoot = resolve("packages", name, "src");
  function checkSpecifier(specifier, source) {
    if (specifier.startsWith(".")) {
      const target = relative(sourceRoot, resolve(dirname(source), specifier));
      assert.ok(
        !isAbsolute(target) && !target.startsWith("..") && specifier.endsWith(".js"),
        `Outside package or missing JS extension: ${source} -> ${specifier}`,
      );
    } else {
      assert.ok(
        [...allowed.runtime, ...allowed.peers].includes(specifier),
        `Undeclared or platform-specific import: ${source} -> ${specifier}`,
      );
    }
  }
  visitFiles(sourceRoot, (path) => {
    const source = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
        assert.ok(ts.isStringLiteral(node.moduleSpecifier));
        checkSpecifier(node.moduleSpecifier.text, path);
      }
      if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
        const literal = node.argument.literal;
        assert.ok(ts.isStringLiteral(literal), `Invalid type import: ${path}`);
        checkSpecifier(literal.text, path);
      }
      if (
        ts.isImportEqualsDeclaration(node) &&
        ts.isExternalModuleReference(node.moduleReference)
      ) {
        assert.fail(`CommonJS source import is not allowed: ${path}`);
      }
      if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === "require"))
      ) {
        assert.fail(`Dynamic module loading is not allowed in shared source: ${path}`);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  });
}
console.log("Package dependency direction and source boundaries passed.");
