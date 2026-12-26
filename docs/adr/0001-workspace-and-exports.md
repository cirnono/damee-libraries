# ADR 0001 — Public workspace and package boundaries

**Accepted for 0.1.0.** Independent consumers need stable types, runtime validation and deterministic helpers without importing application code.

Use pnpm workspaces, independent package versions and a frozen lockfile. Public APIs use explicit export maps and TypeScript declarations for both ESM and CommonJS. This costs two builds but supports both module systems. Consumers should use structural parsing instead of relying on identity across module systems. Subpath imports keep unrelated modules out of small bundles. Contracts uses Zod as a peer. Core depends on contracts. This avoids bundling framework, database or validation runtimes. Keep UI, authorization, payments and storage in the host.

A single catch-all package would couple unrelated releases. Exposing TypeScript source would push module resolution and transpilation into each consumer. The release workflow tests packed archives in isolation and checks reviewed hashes. Public GitHub visibility does not change the copyright policy or guarantee anonymous npm downloads. GitHub Packages is the only publication target.

## Distribution and release control

The public source repository and the two scoped npm packages use separate visibility controls. An owner-triggered release on protected main binds the exact commit to reviewed SHA256 values and the tested artifact. A read-only verifier runs checks before a separate publication job obtains packages:write through the package-release environment. Credentials are scoped to GitHub Packages. Installation from the GitHub npm registry requires authentication even for a public listing. This adds a consumer setup step but keeps publication credentials and auditing inside the repository's workflow.
