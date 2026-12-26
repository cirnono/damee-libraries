# Installing from GitHub Packages

Check the [release record](release.md) for availability. Use a separate directory outside the workspace for verification. GitHub documents npm authentication even for public packages. Public source browsing, package metadata and tarball retrieval can have different access policies. See [GitHub npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry).

## Access and developer installation

Version 0.1.0 is listed as Public. In independent clean-cache tests, anonymous npm and pnpm installs returned HTTP 401. The same status applied to direct anonymous metadata and tarball requests for each package. Both authenticated clients installed and loaded the release. Configure the scope and read credential for the installer. A GitHub browser session alone cannot authenticate the CLI.

Use a user-level config readable only by its owner, or set NPM_CONFIG_USERCONFIG to a protected file outside the repository. Keep the default registry for third-party dependencies.

```ini
@cirnono:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Use a classic PAT with read:packages in a credential manager. Supply NODE_AUTH_TOKEN only for installation. Never log the token. Start with an empty project and choose one tool:

```sh
npm install --save-exact --strict-peer-deps --ignore-scripts zod@4.6.7 @cirnono/damee-contracts@0.1.0 @cirnono/damee-core@0.1.0
# or in another directory
pnpm add --save-exact --strict-peer-dependencies --ignore-scripts zod@4.6.7 @cirnono/damee-contracts@0.1.0 @cirnono/damee-core@0.1.0
```

Contracts requires Zod >=4.6.6 <5. Core depends on contracts ^0.1.0. Verify the selected registry and resolved versions, including the transitive dependency, and ensure that the lock contains no tokens or local source overrides. Commit the application manifest and one lockfile. Use npm ci or pnpm install --frozen-lockfile. Roll back code, manifest and lockfile together and redeploy the prior tested consumer. Retain published versions for existing lockfiles.

To check the Zod peer before adding the package, declare the exact dependencies in a clean manifest and run a fresh strict install. With pnpm, use `pnpm install --strict-peer-dependencies` on that manifest. Also test the frozen lockfile install. An incremental add can behave differently.

## Build credentials

- GitHub Actions: grant the consuming workflow contents: read and packages: read. Grant the consuming repository Actions Read for the packages when needed. Use setup-node with scope @cirnono, registry-url https://npm.pkg.github.com and the job GITHUB_TOKEN as NODE_AUTH_TOKEN on the install step. Keep credentials out of untrusted PR jobs.
- Docker: exclude all .npmrc and .env files from the context and mount a read-only user config with a BuildKit secret on each authenticated install. Keep credentials out of build arguments, image layers and runtime stages.
- Vercel: use a protected installation-time read credential and the scope mapping above. Restrict the credential to authorized builds and prevent exposure to browser code and untrusted previews. Use short expirations, rotate regularly and revoke on disclosure.

```dockerfile
RUN --mount=type=secret,id=npmrc,required=true \
    NPM_CONFIG_USERCONFIG=/run/secrets/npmrc pnpm install --frozen-lockfile
```
