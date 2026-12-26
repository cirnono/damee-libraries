# 0.1.0 release record

**Published on GitHub Packages.** [Release commit](https://github.com/cirnono/damee-libraries/commit/95095ebee63ff8438ac1ead721af9e80fa0a13b5) · [Verified CI](https://github.com/cirnono/damee-libraries/actions/runs/52012316216) · [Reviewed SHA256 list](0.1.0.sha256).

| Package                                                                                           | Version | Visibility | Workflow                                                                                  |
| ------------------------------------------------------------------------------------------------- | ------- | ---------- | ----------------------------------------------------------------------------------------- |
| [@cirnono/damee-contracts](https://github.com/users/cirnono/packages/npm/package/damee-contracts) | 0.1.0   | Public     | [verify and publish](https://github.com/cirnono/damee-libraries/actions/runs/52012836356) |
| [@cirnono/damee-core](https://github.com/users/cirnono/packages/npm/package/damee-core)           | 0.1.0   | Public     | [verify and publish](https://github.com/cirnono/damee-libraries/actions/runs/52013263661) |

Both workflow runs refer to the same reviewed source. Both artifact sets matched the committed SHA256 values and the locally tested files byte for byte. The authenticated tarballs retrieved from npm.pkg.github.com matched those digests. Neither tarball contains a workspace dependency or bundled third-party implementation. Both packages link to this repository. GitHub returned Public for both package records. The registry returned HTTP 401 on anonymous package metadata and tarball requests.

## Registry acceptance

Two separate directories outside the workspace used empty caches, scoped registry mapping and exact dependency versions. No workspace links, file references, tarball overrides or source imports were used. The tests removed the credential before running package code and the compiler.

| Check                                                                 | npm      | pnpm                           |
| --------------------------------------------------------------------- | -------- | ------------------------------ |
| Unauthenticated install                                               | HTTP 401 | HTTP 401                       |
| Authenticated 0.1.0 install, Zod 4.6.7                                | Passed   | Passed                         |
| Replay from lock                                                      | npm ci   | pnpm install --frozen-lockfile |
| ESM, CommonJS, subpaths and shared contracts/peer resolution          | Passed   | Passed                         |
| TypeScript 5.9.3, strict NodeNext .mts/.cts and Bundler               | Passed   | Passed                         |
| Strict install rejects incompatible Zod 3 in a separate fresh project | ERESOLVE | ERR_PNPM_PEER_DEP_ISSUES       |

The contracts peer is Zod >=4.6.6 <5. Core resolves contracts ^0.1.0. Both installed dependency graphs resolved the same contracts and Zod instance within each consumer. The release checks also exercised packed consumers with Zod 4.6.6 and 4.6.7, Next.js and Expo. Metro exports cover both platforms. Physical device execution remains unverified.

## Manual publication

1. Check the repository and package namespace, rights, visibility, dependency audits, reviewed archive contents, and exact main CI results. Require a PR, up-to-date required checks, no force pushes and no deletion. Restrict the package-release environment to main.
2. The owner dispatches release.yml from main with package, exact version, reviewed full commit SHA and PUBLISH confirmation. Check the SHA against the current head. The verifier builds both archives once, validates the allowlist, runs the installed-consumer tests and compares SHA256 to the committed digest list before and after tests. Only the publication job has packages:write. It verifies the downloaded archives again, refuses an existing version and publishes the same bytes to https://npm.pkg.github.com.
3. Publish contracts first. Check GitHub Package settings and the linked repository. GitHub may assign private visibility on first publication. Confirm Public in the package settings, verify the Registry tarball SHA256 and test installation before dispatching core. Repeat all visibility and archive checks for core. A visibility change to Public is irreversible. See [GitHub Packages visibility](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility).
4. Use two empty projects with independent caches to test npm and pnpm against the registry. Test metadata and downloads with and without credentials, ESM, CommonJS, TypeScript declarations, dependencies and peer rejection. Record actual results only. Do not overwrite or automatically retry published versions.

## Dependency and rights review

The tarballs contain compiled project code, type declarations, package manifests, README and changelog only. Zod is a separately installed MIT-licensed peer. Core depends on contracts. The compiler and the test frameworks are development tools and are not bundled. See [Zod license](https://github.com/colinhacks/zod/blob/main/LICENSE) and [TypeScript license](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt). Distribution retains UNLICENSED pending an explicit licensing decision.
